import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UseGuards, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { VariantService } from './variant.service';
import { CreateVariantDto } from './dto/create-variant.dto';
import { UpdateVariantDto } from './dto/update-variant.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Variants')
@Controller('variants')
export class VariantController {
  constructor(private readonly service: VariantService) {}

  @Get()
  @ApiOperation({ summary: 'Get all variants' })
  @ApiQuery({ name: 'productId', required: false })
  async findAll(@Query('productId') productId?: string) {
    const data = await this.service.findAll(productId ? Number(productId) : undefined);
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const data = await this.service.findOne(id);
    return { success: true, data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateVariantDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Variant created successfully', data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateVariantDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Variant updated successfully', data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Variant deleted successfully' };
  }
}