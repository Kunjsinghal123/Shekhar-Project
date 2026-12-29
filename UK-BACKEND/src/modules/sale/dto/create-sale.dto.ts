import {
  IsInt, IsOptional, IsNumber, IsString, IsEnum, IsBoolean, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/* ================= ENUMS ================= */

export enum SalePaymentMode {
  CASH   = 'cash',
  UPI    = 'upi',
  BANK   = 'bank',
  CREDIT = 'credit',
}

export enum SaleStatus {
  PENDING   = 'pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  RETURNED  = 'returned',
}

export enum InvoiceStatus {
  PENDING   = 'pending',
  GENERATED = 'generated',
}

/* ================= CREATE SALE DTO ================= */

export class CreateSaleDto {
  @ApiPropertyOptional({ example: 1, description: 'Customer ID (optional for walk-in)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number;


  @ApiPropertyOptional({ example: 1, description: 'Admin/Staff ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  adminId?: number;

  @ApiProperty({ example: '2026-05-25', description: 'Sale date (YYYY-MM-DD)' })
  @IsString()
  saleDate!: string;

  @ApiPropertyOptional({
    example: false,
    description: 'true = item salePrice already includes VAT. Default false (prices are VAT-exclusive).',
  })
  @IsOptional()
  @IsBoolean()
  pricesIncludeVat?: boolean;

  /* Financials — when `items` are sent, subtotal/taxAmount/grandTotal are calculated by the server */
  @ApiPropertyOptional({ example: 65000, description: 'Ignored when items are provided (server calculates)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  subtotal?: number;

  @ApiPropertyOptional({ example: 0, description: 'VAT amount. Ignored when items are provided (server calculates)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  taxAmount?: number;

  @ApiPropertyOptional({ example: 500, description: 'Discount, in the same basis as item prices (net, or gross if pricesIncludeVat)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountAmount?: number;

  @ApiPropertyOptional({ example: 64500, description: 'Ignored when items are provided (server calculates)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  grandTotal?: number;

  @ApiPropertyOptional({ example: 64500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  paidAmount?: number;

  /* Payment & Status */
  @ApiPropertyOptional({ enum: SalePaymentMode, example: SalePaymentMode.CASH })
  @IsOptional()
  @IsEnum(SalePaymentMode)
  paymentMode?: SalePaymentMode;

  @ApiPropertyOptional({ enum: SaleStatus, example: SaleStatus.COMPLETED })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({ enum: InvoiceStatus, example: InvoiceStatus.PENDING })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  invoiceStatus?: InvoiceStatus;

  @ApiPropertyOptional({ example: 'Handle with care' })
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({
    description: 'Array of items to sell (by variant, optional vendorId, and quantity)',
    example: [{ variantId: 1, vendorId: 2, quantity: 2, salePrice: 15000 }]
  })
  @IsOptional()
  items?: {
    variantId: number;
    vendorId?: number;
    quantity: number;
    salePrice: number;
  }[];
}