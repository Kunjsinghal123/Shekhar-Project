import {
  IsString, IsNotEmpty, IsOptional, IsEmail,
  MaxLength, IsEnum, IsInt, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum VendorType {
  BULK        = 'BULK',
  DISTRIBUTOR = 'DISTRIBUTOR',
  REFURBISHER = 'REFURBISHER',
  OTHER       = 'OTHER',
}

export class CreateVendorDto {
  @ApiProperty({ example: 'Tech Distributors Pvt Ltd' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: '9876543210' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  phone?: string;

  @ApiPropertyOptional({ example: 'vendor@example.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  email?: string;

  @ApiPropertyOptional({ example: 'Mumbai, Maharashtra' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ enum: VendorType, example: VendorType.BULK })
  @IsOptional()
  @IsEnum(VendorType)
  type?: VendorType;

  @ApiPropertyOptional({ example: 'GB123456789', description: 'VAT registration number' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  vatNo?: string;

  @ApiPropertyOptional({ enum: ['active', 'inactive'], example: 'active' })
  @IsOptional()
  @IsEnum(['active', 'inactive'])
  status?: 'active' | 'inactive';
}