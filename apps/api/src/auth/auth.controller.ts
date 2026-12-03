import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  GeneratePayloadDto,
  UpdateProfileDto,
  VerifyLoginDto,
} from './auth.dto';
import {
  AUTH_COOKIE_NAME,
  type AuthenticatedRequest,
  extractJwtFromRequest,
  WalletAuthGuard,
} from './auth.guard';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('payload')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate thirdweb SIWE login payload for MetaMask',
  })
  async getLoginPayload(@Body() dto: GeneratePayloadDto) {
    return this.authService.generatePayload(dto.address, dto.chainId);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify MetaMask signature, upsert user by walletAddress, and issue JWT',
  })
  async login(
    @Body() dto: VerifyLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { jwt, user, isNewUser } = await this.authService.verifyAndLogin(
      dto.payload,
      dto.signature,
    );

    res.cookie(AUTH_COOKIE_NAME, jwt, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      token: jwt,
      user,
      isNewUser,
    };
  }

  @Get('is-logged-in')
  @ApiOperation({ summary: 'Check whether the current session is authenticated' })
  @ApiQuery({ name: 'address', required: false })
  async isLoggedIn(
    @Req() req: Request,
    @Query('address') address?: string,
  ): Promise<{ isLoggedIn: boolean }> {
    const jwt = extractJwtFromRequest(req);
    if (!jwt) {
      return { isLoggedIn: false };
    }

    const user = await this.authService.verifyToken(jwt);
    if (!user) {
      return { isLoggedIn: false };
    }

    if (
      address &&
      user.walletAddress.toLowerCase() !== address.toLowerCase()
    ) {
      return { isLoggedIn: false };
    }

    return { isLoggedIn: true };
  }

  @Get('me')
  @UseGuards(WalletAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the authenticated wallet user profile' })
  async getMe(@Req() req: AuthenticatedRequest) {
    return { user: req.user };
  }

  @Patch('me')
  @UseGuards(WalletAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update the authenticated wallet user profile' })
  async updateMe(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    const updated = await this.authService.updateProfile(
      req.user!.id,
      dto.name,
    );
    return { user: updated };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear the authentication session cookie' })
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    return { ok: true };
  }
}
