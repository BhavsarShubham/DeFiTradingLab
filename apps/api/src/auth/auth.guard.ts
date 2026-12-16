import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService, type AuthUserResponse } from './auth.service';

export const AUTH_COOKIE_NAME = 'defi_lab_jwt';

export interface AuthenticatedRequest extends Request {
  user?: AuthUserResponse;
}

export function extractJwtFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const rawCookie = req.headers.cookie;
  if (!rawCookie) return null;

  for (const part of rawCookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === AUTH_COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }

  return null;
}

@Injectable()
export class WalletAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const jwt = extractJwtFromRequest(req);

    if (!jwt) {
      throw new UnauthorizedException('Missing authentication token.');
    }

    const user = await this.authService.verifyToken(jwt);
    if (!user) {
      throw new UnauthorizedException('Invalid or expired session.');
    }

    req.user = user;
    return true;
  }
}
