import { Controller, Get, Post, Patch, Delete, Param, Body, ParseIntPipe, HttpCode, HttpStatus, UseGuards, Query, DefaultValuePipe } from '@nestjs/common';
import { AttributeService } from './attribute.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Attributes')
@Controller('attributes')
export class AttributeController {
  constructor(private readonly service: AttributeService) {}

  @Get()
  @ApiOperation({ summary: 'Get all attributes' })
  @ApiQuery({ name: 'showAll', required: false })
  async findAll(@Query('showAll', new DefaultValuePipe('true')) showAll: string) {
    const data = await this.service.findAll(showAll !== 'false');
    return { success: true, count: data.length, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get attribute by ID' })
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return { success: true, data: await this.service.findOne(id) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Post() @HttpCode(HttpStatus.CREATED) @ApiOperation({ summary: 'Create attribute' })
  async create(@Body() dto: CreateAttributeDto) {
    return { success: true, message: 'Attribute created successfully', data: await this.service.create(dto) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Patch(':id') @ApiOperation({ summary: 'Update attribute' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAttributeDto) {
    return { success: true, message: 'Attribute updated successfully', data: await this.service.update(id, dto) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Delete(':id') @HttpCode(HttpStatus.OK) @ApiOperation({ summary: 'Delete attribute' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Attribute deleted successfully' };
  }
}