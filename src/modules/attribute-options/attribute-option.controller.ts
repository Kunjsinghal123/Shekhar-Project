import { Controller, Get, Post, Body, Param, Patch, Delete, ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query } from '@nestjs/common';
import { AttributeOptionService } from './attribute-option.service';
import { CreateAttributeOptionDto } from './dto/create-attribute-option.dto';
import { UpdateAttributeOptionDto } from './dto/update-attribute-option.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Attribute Options')
@Controller('attribute-options')
export class AttributeOptionController {
  constructor(private readonly service: AttributeOptionService) {}

  @Get() @ApiOperation({ summary: 'Get all attribute options' }) @ApiQuery({ name: 'attributeId', required: false })
  async findAll(@Query('attributeId') attributeId?: string) {
    const data = await this.service.findAll(attributeId ? Number(attributeId) : undefined);
    return { success: true, count: data.length, data };
  }

  @Get(':id') @ApiOperation({ summary: 'Get attribute option by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return { success: true, data: await this.service.findOne(id) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Post() @HttpCode(HttpStatus.CREATED) @ApiOperation({ summary: 'Create attribute option' })
  async create(@Body() dto: CreateAttributeOptionDto) {
    return { success: true, message: 'Attribute option created successfully', data: await this.service.create(dto) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Patch(':id') @ApiOperation({ summary: 'Update attribute option' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAttributeOptionDto) {
    return { success: true, message: 'Attribute option updated successfully', data: await this.service.update(id, dto) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Delete(':id') @HttpCode(HttpStatus.OK) @ApiOperation({ summary: 'Delete attribute option' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Attribute option deleted successfully' };
  }
}