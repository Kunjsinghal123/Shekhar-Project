import {
  Controller, Get, Post, Body, Param, Delete, Patch,
  ParseIntPipe, UseGuards, HttpCode, HttpStatus, Query
} from '@nestjs/common';
import { PurchaseService } from './purchase.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Purchases')
@Controller('purchases')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PurchaseController {
  constructor(private readonly service: PurchaseService) {}

  @Get()
  @ApiQuery({ name: 'vendorId',   required: false, type: Number })
  @ApiQuery({ name: 'locationId', required: false, type: Number })
  @ApiQuery({ name: 'status',     required: false, type: String })
  @ApiQuery({ name: 'variantId',  required: false, type: Number })
  @ApiQuery({ name: 'limit',      required: false, type: Number })
  @ApiQuery({ name: 'fromDate',   required: false, type: String })
  @ApiQuery({ name: 'toDate',     required: false, type: String })
  async findAll(
    @Query('vendorId')   vendorId?:   string,
    @Query('locationId') locationId?: string,
    @Query('status')     status?:     string,
    @Query('variantId')  variantId?:  string,
    @Query('limit')      limit?:      string,
    @Query('fromDate')   fromDate?:   string,
    @Query('toDate')     toDate?:     string,
  ) {
    const data = await this.service.findAll({
      vendorId:   vendorId   ? +vendorId   : undefined,
      locationId: locationId ? +locationId : undefined,
      status,
      variantId:  variantId  ? +variantId  : undefined,
      limit:      limit      ? +limit      : undefined,
      fromDate,
      toDate,
    });
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreatePurchaseDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Purchase created successfully', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Purchase deleted' };
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePurchaseDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Purchase updated successfully', data };
  }
}