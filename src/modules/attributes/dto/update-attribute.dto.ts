import { IsOptional, IsString, IsEnum, IsBoolean } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeType, AttributeScope } from './create-attribute.dto';

export class UpdateAttributeDto {
  @ApiPropertyOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsOptional() @IsString()
  code?: string;

  @ApiPropertyOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsOptional() @IsString()
  label?: string;

  @ApiPropertyOptional({ enum: AttributeType })
  @IsOptional() @IsEnum(AttributeType)
  dataType?: AttributeType;

  @ApiPropertyOptional({ enum: AttributeScope })
  @IsOptional() @IsEnum(AttributeScope)
  scope?: AttributeScope;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => { if (value === 'true' || value === true) return true; if (value === 'false' || value === false) return false; return value; })
  @IsBoolean()
  isVariant?: boolean;

  @ApiPropertyOptional({ enum: ['active', 'inactive'] })
  @IsOptional() @IsString()
  status?: 'active' | 'inactive';
}