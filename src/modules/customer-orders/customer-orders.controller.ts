import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
  Query,
} from '@nestjs/common';
import { CustomerOrdersService } from './customer-orders.service';
import { CreateCustomerOrderDto } from './dto/create-customer-order.dto';
import { UpdateCustomerOrderDto, UpdateCustomerOrderStatusDto } from './dto/update-customer-order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CustomerOrderStatus } from '@prisma/client';

@ApiTags('Customer Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customer-orders')
export class CustomerOrdersController {
  constructor(private readonly service: CustomerOrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new customer order / demand' })
  async create(@Body() dto: CreateCustomerOrderDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Customer order created successfully', data };
  }

  @Get('pending-demands')
  @ApiOperation({ summary: 'Get pending customer items/demands ready for purchase suggestions' })
  @ApiQuery({ name: 'customerId', required: false, type: Number })
  async getPendingDemands(@Query('customerId') customerId?: string) {
    const data = await this.service.getPendingDemands(customerId ? Number(customerId) : undefined);
    return { success: true, count: data.length, data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all customer orders' })
  @ApiQuery({ name: 'customerId', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'purchased', 'fulfilled', 'cancelled'] })
  @ApiQuery({ name: 'priority', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async findAll(
    @Query('customerId') customerId?: string,
    @Query('status') status?: CustomerOrderStatus,
    @Query('priority') priority?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.service.findAll({
      customerId: customerId ? Number(customerId) : undefined,
      status,
      priority,
      search,
    });
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get customer order by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update customer order' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCustomerOrderDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Customer order updated', data };
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update customer order status' })
  async updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCustomerOrderStatusDto) {
    const data = await this.service.updateStatus(id, dto);
    return { success: true, message: 'Customer order status updated', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete customer order' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Customer order deleted' };
  }
}
