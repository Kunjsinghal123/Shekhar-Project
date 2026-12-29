import {
  IsInt, IsOptional, IsArray, ValidateNested,
  IsNumber, Min, IsString, IsDateString, IsEnum, IsBoolean
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PurchaseItemDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  variantId!: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  vendorId?: number;

  @ApiProperty({ example: 55000, description: 'Unit cost (VAT-exclusive, or VAT-inclusive if pricesIncludeVat = true)' })
  @IsNumber()
  @Min(0)
  purchasePrice!: number;

  @ApiPropertyOptional({ example: 60000, description: 'Expected selling price (net)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sellingPrice?: number;
}

export class CreatePurchaseDto {
  // Global vendorId is kept for backward compatibility but is optional and can be ignored.
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  vendorId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerOrderId?: number;


  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @ApiPropertyOptional({ example: 110000, description: 'Ignored when items are provided (server calculates VAT-inclusive total)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalAmount?: number;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  paidAmount?: number;

  @ApiPropertyOptional({ description: 'true = purchasePrice already includes VAT. Default false.' })
  @IsOptional()
  @IsBoolean()
  pricesIncludeVat?: boolean;

  @ApiPropertyOptional({ description: 'false = no VAT charged on this purchase (e.g. buying from a private individual). Default true.' })
  @IsOptional()
  @IsBoolean()
  vatApplicable?: boolean;

  @ApiPropertyOptional({ enum: ['cash', 'upi', 'bank', 'credit'] })
  @IsOptional()
  @IsEnum(['cash', 'upi', 'bank', 'credit'])
  paymentMode?: string;

  @ApiPropertyOptional({ enum: ['pending', 'received', 'partial', 'cancelled'] })
  @IsOptional()
  @IsEnum(['pending', 'received', 'partial', 'cancelled'])
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  invoiceNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({ type: [PurchaseItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseItemDto)
  items?: PurchaseItemDto[];
}