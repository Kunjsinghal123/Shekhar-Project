import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query,
} from '@nestjs/common';
import { SaleService } from './sale.service';
import { CreateSaleDto, SaleStatus, InvoiceStatus } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  ApiTags, ApiOperation, ApiBearerAuth, ApiQuery,
} from '@nestjs/swagger';

@ApiTags('Sales')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sales')
export class SaleController {
  constructor(private readonly service: SaleService) {}

  /* ================= CREATE ================= */

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new sale' })
  async create(@Body() dto: CreateSaleDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Sale created successfully', data };
  }

  /* ================= SUMMARY (before :id route) ================= */

  @Get('summary')
  @ApiOperation({ summary: 'Get sales summary (revenue, paid, due)' })
  @ApiQuery({ name: 'locationId', required: false })
  @ApiQuery({ name: 'fromDate',   required: false, example: '2026-05-01' })
  @ApiQuery({ name: 'toDate',     required: false, example: '2026-05-31' })
  async summary(
    @Query('locationId') locationId?: string,
    @Query('fromDate')   fromDate?: string,
    @Query('toDate')     toDate?: string,
  ) {
    const data = await this.service.summary(
      locationId ? Number(locationId) : undefined,
      fromDate,
      toDate,
    );
    return { success: true, data };
  }

  /* ================= GET ALL ================= */

  @Get()
  @ApiOperation({ summary: 'Get all sales' })
  @ApiQuery({ name: 'customerId',    required: false })
  @ApiQuery({ name: 'locationId',    required: false })
  @ApiQuery({ name: 'status',        required: false, enum: SaleStatus })
  @ApiQuery({ name: 'invoiceStatus', required: false, enum: InvoiceStatus })
  @ApiQuery({ name: 'fromDate',      required: false, example: '2026-05-01' })
  @ApiQuery({ name: 'toDate',        required: false, example: '2026-05-31' })
  @ApiQuery({ name: 'variantId',     required: false })
  @ApiQuery({ name: 'limit',         required: false })
  async findAll(
    @Query('customerId')    customerId?: string,
    @Query('locationId')    locationId?: string,
    @Query('status')        status?: string,
    @Query('invoiceStatus') invoiceStatus?: string,
    @Query('fromDate')      fromDate?: string,
    @Query('toDate')        toDate?: string,
    @Query('variantId')     variantId?: string,
    @Query('limit')         limit?: string,
  ) {
    const data = await this.service.findAll({
      customerId:    customerId ? Number(customerId) : undefined,
      locationId:    locationId ? Number(locationId) : undefined,
      status,
      invoiceStatus,
      fromDate,
      toDate,
      variantId:     variantId ? Number(variantId) : undefined,
      limit:         limit ? Number(limit) : undefined,
    });
    return { success: true, count: data.length, data };
  }

  /* ================= GET ONE ================= */

  @Get(':id')
  @ApiOperation({ summary: 'Get sale by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  /* ================= UPDATE ================= */

  @Patch(':id')
  @ApiOperation({ summary: 'Update sale' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSaleDto,
  ) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Sale updated successfully', data };
  }

  /* ================= DELETE ================= */

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete sale' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    const result = await this.service.remove(id);
    return { success: true, ...result };
  }
}