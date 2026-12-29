import { IsInt, IsNotEmpty, IsString, Min, IsOptional } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateModelDto {
  @ApiProperty({ example: 1 })
  @Transform(({ value }) => (value !== undefined ? Number(value) : value))
  @Type(() => Number)
  @IsInt()
  @Min(1)
  brandId!: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : undefined))
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  @ApiProperty({ example: 'iPhone 15 Pro' })
  @Transform(({ value }) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined))
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 2025 })
  @IsOptional()
  @Transform(({ value }) => (value !== undefined && value !== '' ? Number(value) : undefined))
  @Type(() => Number)
  @IsInt()
  launchYear?: number;

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'discontinued'] })
  @IsOptional()
  @IsString()
  status?: 'active' | 'discontinued';
}