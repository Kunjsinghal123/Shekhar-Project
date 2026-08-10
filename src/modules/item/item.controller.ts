import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query } from '@nestjs/common';
import { ItemService } from './item.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Items')
@ApiBearerAuth()
@Controller('items')
@UseGuards(JwtAuthGuard)
export class ItemController {
  constructor(private readonly service: ItemService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new inventory item' })
  async create(@Body() dto: CreateItemDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Item created successfully', data };
  }

  @Get()
  @ApiOperation({ summary: 'Get all inventory items' })
  @ApiQuery({ name: 'variantId', required: false })
  @ApiQuery({ name: 'status', required: false })
  async findAll(@Query('variantId') variantId?: string, @Query('status') status?: string) {
    const data = await this.service.findAll({ variantId: variantId ? Number(variantId) : undefined, status });
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single item by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update inventory item' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateItemDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Item updated successfully', data };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete inventory item permanently' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Item deleted successfully' };
  }
}