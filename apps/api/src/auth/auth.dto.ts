import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEthereumAddress,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import type { LoginPayload } from 'thirdweb/auth';

export class GeneratePayloadDto {
  @ApiProperty({
    description: 'User MetaMask EVM wallet address',
    example: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  })
  @IsEthereumAddress()
  address!: string;

  @ApiPropertyOptional({
    description: 'Optional EVM chain ID',
    example: '1',
  })
  @IsOptional()
  @IsString()
  chainId?: string;
}

export class VerifyLoginDto {
  @ApiProperty({
    description: 'SIWE LoginPayload returned by /auth/payload',
  })
  @IsObject()
  payload!: LoginPayload;

  @ApiProperty({
    description: 'Cryptographic signature produced by MetaMask',
    example: '0x...',
  })
  @IsString()
  @IsNotEmpty()
  signature!: string;
}

export class UpdateProfileDto {
  @ApiPropertyOptional({
    description: 'Display name for the wallet user',
    example: 'Satoshi',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}
