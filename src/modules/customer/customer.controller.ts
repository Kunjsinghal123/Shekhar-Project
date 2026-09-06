import {
  Controller, Get, Post, Body, Patch, Param,
  Delete, ParseIntPipe, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { CustomerService } from './customer.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';

@ApiTags('Customers')
@Controller('customers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CustomerController {
  constructor(private readonly service: CustomerService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create customer' })
  async create(@Body() dto: CreateCustomerDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Customer created successfully', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all customers' })
  @ApiQuery({ name: 'search', required: false })
  async findAll(@Query('search') search?: string) {
    const data = await this.service.findAll(search);
    return { success: true, count: data.length, data };
  }

  @Get('balances')
  @ApiOperation({ summary: 'Get all customers with balance sheets' })
  async getBalances() {
    const data = await this.service.getBalances();
    return { success: true, data };
  }

  @Get(':id/ledger')
  @ApiOperation({ summary: 'Get detailed monthly ledger for a customer' })
  async getLedger(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.getLedger(id);
    return { success: true, data };
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Collect payment from customer' })
  async addPayment(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { amount: number; paymentMode?: string; reference?: string; remarks?: string },
  ) {
    const data = await this.service.addPayment(id, dto);
    return { success: true, message: 'Payment recorded successfully', data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update customer' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCustomerDto,
  ) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Customer updated successfully', data };
  }

  @Patch(':id/toggle-status')
  @ApiOperation({ summary: 'Toggle customer active/inactive status' })
  async toggleStatus(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.toggleStatus(id);
    return { success: true, message: `Customer status set to ${data.status}`, data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete customer' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Customer deleted successfully' };
  }
}