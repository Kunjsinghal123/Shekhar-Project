import { IsString, IsOptional, IsInt, IsIn, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum LocationType {
  SHOP = 'SHOP',
  WAREHOUSE = 'WAREHOUSE',
  OFFICE = 'OFFICE',
}

export class CreateLocationDto {
  @ApiProperty({ example: 'Main Shop' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ enum: LocationType, example: 'SHOP' })
  @IsOptional()
  @IsEnum(LocationType)
  type?: LocationType;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  stateId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  cityId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'inactive'] })
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}