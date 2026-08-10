import {
  Controller, Get, Post, Param, ParseIntPipe,
  Query, UseGuards, Body, HttpCode, HttpStatus,
} from '@nestjs/common';
import { DailySalesService } from './daily-sales.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class AggregateDto {
  @ApiProperty({ example: '2026-05-24' })
  @IsString()
  date!: string;

  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  locationId!: number;
}

@ApiTags('Daily Sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('daily-sales')
export class DailySalesController {
  constructor(private readonly service: DailySalesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all daily sales records' })
  @ApiQuery({ name: 'locationId', required: false })
  @ApiQuery({ name: 'fromDate',   required: false, example: '2026-05-01' })
  @ApiQuery({ name: 'toDate',     required: false, example: '2026-05-31' })
  async findAll(
    @Query('locationId') locationId?: string,
    @Query('fromDate')   fromDate?: string,
    @Query('toDate')     toDate?: string,
  ) {
    const data = await this.service.findAll(
      locationId ? Number(locationId) : undefined,
      fromDate,
      toDate,
    );
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get daily sale by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Post('aggregate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Aggregate sales for a date + location' })
  async aggregate(@Body() dto: AggregateDto) {
    const data = await this.service.aggregateForDate(dto.date, dto.locationId);
    return { success: true, message: 'Aggregated successfully', data };
  }
}