import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCmsDto } from './dto/create-cms.dto';
import { UpdateCmsDto } from './dto/update-cms.dto';

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCmsDto) {
    return this.prisma.cmsPage.create({ data: { title: dto.title, slug: dto.slug, content: dto.content } });
  }

  async findAll() {
    return this.prisma.cmsPage.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findBySlug(slug: string) {
    const page = await this.prisma.cmsPage.findFirst({ where: { slug } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async findOne(id: number) {
    const page = await this.prisma.cmsPage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  async update(id: number, dto: UpdateCmsDto) {
    await this.findOne(id);
    return this.prisma.cmsPage.update({ where: { id }, data: { ...dto } });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.cmsPage.delete({ where: { id } });
  }
}