import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { WalletAuthGuard } from './auth.guard';
import { AuthService } from './auth.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, WalletAuthGuard],
  exports: [AuthService, WalletAuthGuard],
})
export class AuthModule {}
