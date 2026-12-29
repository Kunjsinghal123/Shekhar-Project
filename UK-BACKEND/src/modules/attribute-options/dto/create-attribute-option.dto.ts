import { IsInt, IsNotEmpty, IsString, MaxLength, Min, IsOptional } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAttributeOptionDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number) @IsInt() @Min(1)
  attributeId!: number;

  @ApiProperty({ example: '128gb' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsString() @IsNotEmpty() @MaxLength(100)
  value!: string;

  @ApiProperty({ example: '128 GB' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @IsNotEmpty() @MaxLength(100)
  label!: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional() @Type(() => Number) @IsInt()
  sortOrder?: number;
}