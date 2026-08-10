import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query,
} from '@nestjs/common';
import { CustomerNotesService } from './customer-notes.service';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { UpdateCustomerNoteDto } from './dto/update-customer-note.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Customer Notes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customer-notes')
export class CustomerNotesController {
  constructor(private readonly service: CustomerNotesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add note to customer' })
  async create(@Body() dto: CreateCustomerNoteDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Note added successfully', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all customer notes' })
  @ApiQuery({ name: 'customerId', required: false })
  async findAll(@Query('customerId') customerId?: string) {
    const data = await this.service.findAll(customerId ? Number(customerId) : undefined);
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get note by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update note' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCustomerNoteDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Note updated', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete note' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Note deleted' };
  }
}