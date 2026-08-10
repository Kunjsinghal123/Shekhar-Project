import { IsString, IsNotEmpty, IsEnum, IsOptional, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum AttributeType { TEXT = 'TEXT', NUMBER = 'NUMBER', DECIMAL = 'DECIMAL', BOOLEAN = 'BOOLEAN', SELECT = 'SELECT', MULTISELECT = 'MULTISELECT', DATE = 'DATE' }
export enum AttributeScope { PRODUCT = 'PRODUCT', VARIANT = 'VARIANT', ITEM = 'ITEM' }

export class CreateAttributeDto {
  @ApiProperty({ example: 'storage' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsString() @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Storage' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @IsNotEmpty()
  label!: string;

  @ApiProperty({ example: 'SELECT', enum: AttributeType })
  @IsEnum(AttributeType)
  dataType!: AttributeType;

  @ApiProperty({ example: 'VARIANT', enum: AttributeScope })
  @IsEnum(AttributeScope)
  scope!: AttributeScope;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(({ value }) => { if (value === 'true' || value === true) return true; if (value === 'false' || value === false) return false; return value; })
  @IsBoolean()
  isVariant?: boolean;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional() @IsString()
  status?: 'active' | 'inactive';
}