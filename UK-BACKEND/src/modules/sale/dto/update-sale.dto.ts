import {
  IsInt, IsOptional, IsNumber, IsString, IsEnum, IsBoolean, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SalePaymentMode, SaleStatus, InvoiceStatus } from './create-sale.dto';

export class UpdateSaleDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number;


  @ApiPropertyOptional({ example: '2026-05-25' })
  @IsOptional()
  @IsString()
  saleDate?: string;

  @ApiPropertyOptional({ description: 'true = item salePrice already includes VAT' })
  @IsOptional()
  @IsBoolean()
  pricesIncludeVat?: boolean;

  @ApiPropertyOptional({ example: 65000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  subtotal?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  taxAmount?: number;

  @ApiPropertyOptional({ example: 500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  discountAmount?: number;

  @ApiPropertyOptional({ example: 64500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  grandTotal?: number;

  @ApiPropertyOptional({ example: 64500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  paidAmount?: number;

  @ApiPropertyOptional({ enum: SalePaymentMode })
  @IsOptional()
  @IsEnum(SalePaymentMode)
  paymentMode?: SalePaymentMode;

  @ApiPropertyOptional({ enum: SaleStatus })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({ enum: InvoiceStatus })
  @IsOptional()
  @IsEnum(InvoiceStatus)
  invoiceStatus?: InvoiceStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({
    description: 'Array of items to sell (by variant and quantity)',
    example: [{ variantId: 1, quantity: 2, salePrice: 15000 }]
  })
  @IsOptional()
  items?: {
    variantId: number;
    vendorId?: number;
    quantity: number;
    salePrice: number;
  }[];
}