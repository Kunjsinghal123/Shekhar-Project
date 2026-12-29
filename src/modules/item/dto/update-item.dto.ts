import { IsOptional, IsString, MaxLength, Matches, IsInt, Min, IsArray, ValidateNested, IsNumber, IsEnum, Length } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ItemStatus } from '@prisma/client';

export class UpdateItemAttributeDto {
  @IsOptional() @IsString() code?:  string;
  @IsOptional() @IsString() value?: string;
}

export class UpdateItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    return trimmed.toUpperCase();
  })
  @IsString()
  @MaxLength(150)
  @Matches(/^[A-Z0-9\-_/]+$/, { message: 'Serial number contains invalid characters' })
  serialNo?: string;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  variantId?: number;


  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? undefined : Number(value)))
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0)
  purchasePrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? undefined : Number(value)))
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0)
  salePrice?: number;

  @ApiPropertyOptional({ enum: ItemStatus })
  @IsOptional() @IsEnum(ItemStatus)
  status?: ItemStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === null || value === undefined ? null : Number(value)))
  customerId?: number | null;

  @ApiPropertyOptional({ type: [UpdateItemAttributeDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => UpdateItemAttributeDto)
  attributes?: UpdateItemAttributeDto[];
}