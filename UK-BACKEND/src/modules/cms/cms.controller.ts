import { Controller, Post, Body, Get, Param, Delete, Patch, ParseIntPipe, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { CmsService } from './cms.service';
import { CreateCmsDto } from './dto/create-cms.dto';
import { UpdateCmsDto } from './dto/update-cms.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(private readonly service: CmsService) {}

  @Get('slug/:slug') @ApiOperation({ summary: 'Get CMS page by slug (Public)' })
  async findBySlug(@Param('slug') slug: string) {
    return { success: true, data: await this.service.findBySlug(slug) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Post() @HttpCode(HttpStatus.CREATED) @ApiOperation({ summary: 'Create CMS page' })
  async create(@Body() dto: CreateCmsDto) {
    return { success: true, message: 'CMS page created successfully', data: await this.service.create(dto) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Get() @ApiOperation({ summary: 'Get all CMS pages' })
  async findAll() {
    const data = await this.service.findAll();
    return { success: true, count: data.length, data };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Patch(':id') @ApiOperation({ summary: 'Update CMS page' })
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCmsDto) {
    return { success: true, message: 'CMS page updated successfully', data: await this.service.update(id, dto) };
  }

  @UseGuards(JwtAuthGuard) @ApiBearerAuth()
  @Delete(':id') @HttpCode(HttpStatus.OK) @ApiOperation({ summary: 'Delete CMS page' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'CMS page deleted permanently' };
  }
}