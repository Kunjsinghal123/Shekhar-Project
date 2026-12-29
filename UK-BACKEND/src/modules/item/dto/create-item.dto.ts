import { IsInt, IsNotEmpty, IsString, MaxLength, Min, Matches, IsOptional, IsArray, ValidateNested, IsNumber, Length, IsEnum } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ItemStatus } from '@prisma/client';

export class ItemAttributeDto {
  @ApiProperty({ example: 'imei1' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: '356789012345678' })
  @IsString()
  @IsNotEmpty()
  value!: string;
}

export class CreateItemDto {
  @ApiProperty({ example: 'SN-001-IPHONE15' })
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    return trimmed.toUpperCase();
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  @Matches(/^[A-Z0-9\-_/]+$/, { message: 'Serial number contains invalid characters' })
  serialNo?: string;

  @ApiProperty({ example: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  variantId!: number;


  @ApiPropertyOptional({ example: 55000 })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? undefined : Number(value)))
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  purchasePrice?: number;

  @ApiPropertyOptional({ example: 60000 })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? undefined : Number(value)))
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  salePrice?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number;



  @ApiPropertyOptional({ type: [ItemAttributeDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemAttributeDto)
  attributes?: ItemAttributeDto[];

  @ApiPropertyOptional({ enum: ItemStatus, default: ItemStatus.IN_STOCK })
  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus;
}