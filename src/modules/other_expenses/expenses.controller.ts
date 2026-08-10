import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly service: ExpensesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create expense' })
  async create(@Body() dto: CreateExpenseDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Expense created', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all expenses' })
  @ApiQuery({ name: 'locationId', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'fromDate',   required: false })
  @ApiQuery({ name: 'toDate',     required: false })
  async findAll(
    @Query('locationId') locationId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('fromDate')   fromDate?: string,
    @Query('toDate')     toDate?: string,
  ) {
    const data = await this.service.findAll(
      locationId ? Number(locationId) : undefined,
      categoryId ? Number(categoryId) : undefined,
      fromDate,
      toDate,
    );
    return { success: true, count: data.length, data };
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get expense summary/total' })
  @ApiQuery({ name: 'locationId', required: false })
  @ApiQuery({ name: 'fromDate',   required: false })
  @ApiQuery({ name: 'toDate',     required: false })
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

  @Get(':id')
  @ApiOperation({ summary: 'Get expense by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update expense' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateExpenseDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Expense updated', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete expense' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Expense deleted' };
  }
}