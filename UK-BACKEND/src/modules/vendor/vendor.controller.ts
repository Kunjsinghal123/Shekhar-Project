import {
  Controller, Get, Post, Body, Patch, Param, Delete,
  ParseIntPipe, UseGuards, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { VendorService } from './vendor.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';

@ApiTags('Vendors')
@Controller('vendors')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class VendorController {
  constructor(private readonly service: VendorService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create vendor' })
  async create(@Body() dto: CreateVendorDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Vendor created successfully', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all vendors' })
  @ApiQuery({ name: 'search', required: false })
  async findAll(@Query('search') search?: string) {
    const data = await this.service.findAll(search);
    return { success: true, count: data.length, data };
  }

  @Get(':id/ledger')
  @ApiOperation({ summary: 'Get detailed accounts payable ledger for vendor' })
  async getLedger(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.getLedger(id);
    return { success: true, data };
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Record payment made to vendor' })
  async addPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { amount: number; paymentMode?: string; reference?: string; remarks?: string },
  ) {
    const data = await this.service.addPayment(id, dto);
    return { success: true, message: 'Vendor payment recorded successfully', data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vendor by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update vendor' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVendorDto,
  ) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Vendor updated successfully', data };
  }

  @Patch(':id/toggle-status')
  @ApiOperation({ summary: 'Toggle vendor active/inactive status' })
  async toggleStatus(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.toggleStatus(id);
    return { success: true, message: `Vendor status set to ${data.status}`, data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete vendor' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Vendor deleted successfully' };
  }
}