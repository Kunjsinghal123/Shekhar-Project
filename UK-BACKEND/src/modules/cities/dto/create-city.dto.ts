import { IsString, IsOptional, IsInt, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCityDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Type(() => Number)
  stateId: number;

  @ApiProperty({ example: 'Agra' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'AGR' })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({ example: 'active', enum: ['active', 'inactive'] })
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: string;
}