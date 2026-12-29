import { IsInt, IsOptional, IsString, IsNumber, IsArray, ValidateNested, IsDateString, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCustomerOrderItemDto {
  @ApiProperty()
  @IsInt()
  variantId: number;

  @ApiProperty({ default: 1 })
  @IsInt()
  quantity: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  targetPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  sellingPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateCustomerOrderDto {
  @ApiProperty()
  @IsInt()
  customerId: number;


  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  orderDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expectedDate?: string;

  @ApiPropertyOptional({ default: 'normal' })
  @IsOptional()
  @IsString()
  priority?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  advanceAmount?: number;

  @ApiPropertyOptional({ description: 'true = item prices already include VAT. Default false.' })
  @IsOptional()
  @IsBoolean()
  pricesIncludeVat?: boolean;

  @ApiPropertyOptional({ description: 'Optional manual override of the VAT-inclusive total' })
  @IsOptional()
  @IsNumber()
  totalAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiProperty({ type: [CreateCustomerOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCustomerOrderItemDto)
  items: CreateCustomerOrderItemDto[];
}