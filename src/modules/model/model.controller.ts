import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UseGuards, Query, DefaultValuePipe, HttpCode, HttpStatus } from '@nestjs/common';
import { ModelService } from './model.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('Models')
@Controller('models')
export class ModelController {
  constructor(private readonly service: ModelService) {}

  @Get()
  @ApiOperation({ summary: 'Get all models' })
  @ApiQuery({ name: 'brandId', required: false })
  @ApiQuery({ name: 'showAll', required: false })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit: number,
    @Query('brandId') brandId: string,
    @Query('showAll', new DefaultValuePipe('true')) showAll: string,
  ) {
    const data = await this.service.findAll(page, limit, brandId ? Number(brandId) : undefined, showAll !== 'false');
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
  async create(@Body() dto: CreateModelDto) {
    const data = await this.service.create(dto);
    return { success: true, message: 'Model created successfully', data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateModelDto) {
    const data = await this.service.update(id, dto);
    return { success: true, message: 'Model updated successfully', data };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Model deleted successfully' };
  }
}