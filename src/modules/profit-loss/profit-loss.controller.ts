import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query,
} from '@nestjs/common';
import { ProfitLossService } from './profit-loss.service';
import { CreateProfitLossDto } from './dto/create-profit-loss.dto';
import { UpdateProfitLossDto } from './dto/update-profit-loss.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Profit & Loss')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('profit-loss')
export class ProfitLossController {
  constructor(private readonly service: ProfitLossService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create P&L record' })
  async create(@Body() dto: CreateProfitLossDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'P&L record created', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all P&L records' })
  @ApiQuery({ name: 'locationId', required: false })
  @ApiQuery({ name: 'fromDate',   required: false })
  @ApiQuery({ name: 'toDate',     required: false })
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

  @Get('calculate')
  @ApiOperation({ summary: 'Auto-calculate P&L for date range' })
  @ApiQuery({ name: 'fromDate',   required: true })
  @ApiQuery({ name: 'toDate',     required: true })
  @ApiQuery({ name: 'locationId', required: false })
  async calculate(
    @Query('fromDate')   fromDate: string,
    @Query('toDate')     toDate: string,
    @Query('locationId') locationId?: string,
  ) {
    const data = await this.service.calculate(fromDate, toDate, locationId ? Number(locationId) : undefined);
    return { success: true, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get P&L record by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update P&L record' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProfitLossDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'P&L record updated', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete P&L record' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'P&L record deleted' };
  }
}