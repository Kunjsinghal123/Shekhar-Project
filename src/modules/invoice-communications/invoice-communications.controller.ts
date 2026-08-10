import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query,
} from '@nestjs/common';
import { InvoiceCommunicationsService } from './invoice-communications.service';
import { CreateInvoiceCommunicationDto } from './dto/create-invoice-communication.dto';
import { UpdateInvoiceCommunicationDto } from './dto/update-invoice-communication.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Invoice Communications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('invoice-communications')
export class InvoiceCommunicationsController {
  constructor(private readonly service: InvoiceCommunicationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Log invoice communication (WhatsApp/Email/SMS)' })
  async create(@Body() dto: CreateInvoiceCommunicationDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Communication logged', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all communications' })
  @ApiQuery({ name: 'invoiceId', required: false, type: Number })
  async findAll(@Query('invoiceId') invoiceId?: string) {
    const data = await this.service.findAll(
      invoiceId ? Number(invoiceId) : undefined,
    );
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get communication by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update communication status / sentAt / responseMessage' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInvoiceCommunicationDto,
  ) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Communication updated', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete communication log' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Communication log deleted' };
  }
}