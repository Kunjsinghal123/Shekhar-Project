import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

function slugify(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function uniqueSlug(base: string, prisma: PrismaService, excludeId?: number): Promise<string> {
  let slug = slugify(base);
  let counter = 0;
  while (true) {
    const candidate = counter === 0 ? slug : `${slug}-${counter}`;
    const existing = await prisma.category.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    counter++;
  }
}

@Injectable()
export class CategoryService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateCategoryDto) {
    const existing = await this.prisma.category.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
    });
    if (existing) throw new BadRequestException('Category with this name already exists');
    if (dto.parentId) await this.findOne(dto.parentId);
    const slug = await uniqueSlug(dto.name, this.prisma);
    return this.prisma.category.create({
      data: { name: dto.name, slug, parentId: dto.parentId ?? null, status: dto.status ?? 'active' },
      include: { parent: true },
    });
  }

  async findAll(page = 1, limit = 100, showAll = true) {
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);
    const skip = (safePage - 1) * safeLimit;
    return this.prisma.category.findMany({
      where: showAll ? undefined : { status: 'active' },
      orderBy: { id: 'desc' },
      skip,
      take: safeLimit,
      include: { parent: true },
    });
  }

  async findOne(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { parent: true, children: true },
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const current = await this.findOne(id);
    if (dto.name) {
      const existing = await this.prisma.category.findFirst({
        where: { name: { equals: dto.name, mode: 'insensitive' }, NOT: { id } },
      });
      if (existing) throw new BadRequestException('Another category with this name exists');
    }
    if (dto.parentId === id) throw new BadRequestException('Category cannot be its own parent');
    if (dto.parentId) await this.findOne(dto.parentId);
    const slug = dto.name ? await uniqueSlug(dto.name, this.prisma, id) : undefined;
    const updated = await this.prisma.category.update({
      where: { id },
      data: { ...dto, ...(slug ? { slug } : {}) },
      include: { parent: true },
    });
    if (dto.status && dto.status !== current.status) {
      if (dto.status === 'inactive') await this._cascadeInactive(id);
      else if (dto.status === 'active') await this._cascadeActive(id);
    }
    return updated;
  }

  async remove(id: number) {
    await this.findOne(id);
    const productCount = await this.prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) throw new BadRequestException('Cannot delete category because products are linked to it');
    const childCount = await this.prisma.category.count({ where: { parentId: id } });
    if (childCount > 0) throw new BadRequestException('Cannot delete category because it has subcategories');
    return this.prisma.category.delete({ where: { id } });
  }

  private async _getAllDescendantIds(categoryId: number): Promise<number[]> {
    const children = await this.prisma.category.findMany({ where: { parentId: categoryId }, select: { id: true } });
    const ids: number[] = [];
    for (const child of children) {
      ids.push(child.id);
      ids.push(...(await this._getAllDescendantIds(child.id)));
    }
    return ids;
  }

  private async _cascadeInactive(categoryId: number) {
    const descIds = await this._getAllDescendantIds(categoryId);
    const allCatIds = [categoryId, ...descIds];
    if (descIds.length) await this.prisma.category.updateMany({ where: { id: { in: descIds }, status: 'active' }, data: { status: 'inactive' } });
    await this.prisma.product.updateMany({ where: { categoryId: { in: allCatIds }, status: 'active' }, data: { status: 'inactive' } });
    const pIds = (await this.prisma.product.findMany({ where: { categoryId: { in: allCatIds } }, select: { id: true } })).map(p => p.id);
    if (pIds.length) await this.prisma.variant.updateMany({ where: { productId: { in: pIds }, status: 'active' }, data: { status: 'inactive' } });
  }

  private async _cascadeActive(categoryId: number) {
    const descIds = await this._getAllDescendantIds(categoryId);
    const allCatIds = [categoryId, ...descIds];
    if (descIds.length) await this.prisma.category.updateMany({ where: { id: { in: descIds }, status: 'inactive' }, data: { status: 'active' } });
    await this.prisma.product.updateMany({ where: { categoryId: { in: allCatIds }, status: 'inactive' }, data: { status: 'active' } });
    const pIds = (await this.prisma.product.findMany({ where: { categoryId: { in: allCatIds } }, select: { id: true } })).map(p => p.id);
    if (pIds.length) await this.prisma.variant.updateMany({ where: { productId: { in: pIds }, status: 'inactive' }, data: { status: 'active' } });
  }
}