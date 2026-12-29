import {
  Controller, Get, Post, Query, Body, UseGuards,
  HttpCode, HttpStatus,
} from '@nestjs/common';
import { StockSummaryService } from './stock-summary.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class RecalculateDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  variantId!: number;
}

@ApiTags('Stock Summary')
@Controller('stock-summary')
export class StockSummaryController {
  constructor(private readonly service: StockSummaryService) {}

  @Get()
  @ApiOperation({ summary: 'Get stock summary (variant wise)' })
  @ApiQuery({ name: 'variantId',  required: false })
  async findAll(
    @Query('variantId')  variantId?: string,
  ) {
    const data = await this.service.findAll(
      variantId  ? Number(variantId)  : undefined,
    );
    return { success: true, count: data.length, data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('recalculate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Recalculate stock for a variant' })
  async recalculate(@Body() dto: RecalculateDto) {
    const data = await this.service.recalculate(dto.variantId);
    return { success: true, message: 'Stock recalculated', data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('recalculate-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Recalculate ALL stock summaries' })
  async recalculateAll() {
    const data = await this.service.recalculateAll();
    return { success: true, message: 'All stock recalculated', data };
  }
}