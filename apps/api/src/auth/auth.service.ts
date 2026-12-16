import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '@prisma/client';
import { createThirdwebClient } from 'thirdweb';
import { createAuth, type LoginPayload } from 'thirdweb/auth';
import { privateKeyToAccount } from 'thirdweb/wallets';
import { PrismaService } from '../prisma/prisma.service';

export interface AuthUserResponse {
  id: string;
  walletAddress: string;
  name: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

@Injectable()
export class AuthService {
  private authInstance: ReturnType<typeof createAuth> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) { }

  private getThirdwebAuth(): ReturnType<typeof createAuth> {
    if (this.authInstance) {
      return this.authInstance;
    }

    const secretKey = this.config.get<string>('THIRDWEB_SECRET_KEY')?.trim();
    const privateKey = this.config
      .get<string>('THIRDWEB_ADMIN_PRIVATE_KEY')
      ?.trim();
    const domain =
      this.config.get<string>('THIRDWEB_AUTH_DOMAIN')?.trim() ||
      'localhost:3000';

    if (!secretKey || !privateKey) {
      throw new InternalServerErrorException(
        'Thirdweb auth is not configured. Set THIRDWEB_SECRET_KEY and THIRDWEB_ADMIN_PRIVATE_KEY in .env.',
      );
    }

    const client = createThirdwebClient({ secretKey });
    const adminAccount = privateKeyToAccount({
      client,
      privateKey,
    });

    this.authInstance = createAuth({
      domain,
      client,
      adminAccount,
    });

    return this.authInstance;
  }

  async generatePayload(
    address: string,
    chainId?: string,
  ): Promise<LoginPayload> {
    const auth = this.getThirdwebAuth();
    return auth.generatePayload({
      address,
      ...(chainId ? { chainId: Number(chainId) } : {}),
    });
  }

  async verifyAndLogin(
    payload: LoginPayload,
    signature: string,
  ): Promise<{
    jwt: string;
    user: AuthUserResponse;
    isNewUser: boolean;
  }> {
    const auth = this.getThirdwebAuth();
    const verified = await auth.verifyPayload({ payload, signature });

    if (!verified.valid) {
      throw new UnauthorizedException(
        verified.error || 'Invalid wallet signature.',
      );
    }

    const walletAddress = verified.payload.address.toLowerCase();
    const now = new Date();

    const existing = await this.prisma.user.findUnique({
      where: { walletAddress },
    });

    let user: User;
    let isNewUser = false;

    if (existing) {
      user = await this.prisma.user.update({
        where: { id: existing.id },
        data: { lastLoginAt: now },
      });
    } else {
      isNewUser = true;
      const defaultInitialBalance = Number(
        this.config.get<string>('DEFAULT_INITIAL_CASH_USD') ?? '10000.00',
      );
      const shortWallet = `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`;

      user = await this.prisma.user.create({
        data: {
          walletAddress,
          name: `Trader ${shortWallet}`,
          lastLoginAt: now,
          portfolios: {
            create: {
              name: 'Main Paper Fund',
              initialBalance: defaultInitialBalance,
              cashBalance: defaultInitialBalance,
            },
          },
          watchlists: {
            create: {
              name: 'Core Majors',
            },
          },
        },
      });
    }

    const jwt = await auth.generateJWT({ payload: verified.payload });

    return {
      jwt,
      user: this.toPublicUser(user),
      isNewUser,
    };
  }

  async verifyToken(jwt: string): Promise<AuthUserResponse | null> {
    if (!jwt) return null;

    try {
      const auth = this.getThirdwebAuth();
      const result = await auth.verifyJWT({ jwt });
      if (!result.valid || !result.parsedJWT?.sub) {
        return null;
      }

      const walletAddress = result.parsedJWT.sub.toLowerCase();
      const user = await this.prisma.user.findUnique({
        where: { walletAddress },
      });

      return user ? this.toPublicUser(user) : null;
    } catch {
      return null;
    }
  }

  async updateProfile(
    userId: string,
    name?: string,
  ): Promise<AuthUserResponse> {
    const trimmed = name?.trim();
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(trimmed !== undefined ? { name: trimmed || null } : {}),
      },
    });
    return this.toPublicUser(user);
  }

  toPublicUser(user: User): AuthUserResponse {
    return {
      id: user.id,
      walletAddress: user.walletAddress,
      name: user.name,
      lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
