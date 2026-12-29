import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';

function slugify(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function uniqueSlug(base: string, prisma: PrismaService, excludeId?: number): Promise<string> {
  let slug = slugify(base);
  let counter = 0;
  while (true) {
    const candidate = counter === 0 ? slug : `${slug}-${counter}`;
    const existing = await prisma.brand.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    counter++;
  }
}

@Injectable()
export class BrandService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateBrandDto) {
    const existing = await this.prisma.brand.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
    });
    if (existing) throw new BadRequestException('Brand with this name already exists');
    const slug = await uniqueSlug(dto.name, this.prisma);
    
    const brand = await this.prisma.brand.create({ data: { name: dto.name, slug, status: dto.status ?? 'active' } });

    // Sync to Vendor
    const existingVendor = await this.prisma.vendor.findFirst({ where: { name: dto.name } });
    if (!existingVendor) {
      await this.prisma.vendor.create({
        data: {
          name: dto.name,
          type: 'DISTRIBUTOR',
          status: dto.status ?? 'active'
        }
      });
    }

    return brand;
  }

  async findAll(page = 1, limit = 100, showAll = true) {
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);
    const skip = (safePage - 1) * safeLimit;
    return this.prisma.brand.findMany({
      where: showAll ? undefined : { status: 'active' },
      orderBy: { id: 'desc' },
      skip,
      take: safeLimit,
    });
  }

  async findOne(id: number) {
    const brand = await this.prisma.brand.findUnique({ where: { id } });
    if (!brand) throw new NotFoundException('Brand not found');
    return brand;
  }

  async update(id: number, dto: UpdateBrandDto) {
    const current = await this.findOne(id);
    if (dto.name) {
      const existing = await this.prisma.brand.findFirst({
        where: { name: { equals: dto.name, mode: 'insensitive' }, NOT: { id } },
      });
      if (existing) throw new BadRequestException('Another brand with this name exists');
    }
    const slug = dto.name ? await uniqueSlug(dto.name, this.prisma, id) : undefined;
    const updated = await this.prisma.brand.update({
      where: { id },
      data: { ...dto, ...(slug ? { slug } : {}) },
    });
    
    if (dto.name && dto.name !== current.name) {
       // update vendor name
       const vendor = await this.prisma.vendor.findFirst({ where: { name: current.name } });
       if (vendor) {
          await this.prisma.vendor.update({ where: { id: vendor.id }, data: { name: dto.name } });
       }
    }

    if (dto.status && dto.status !== current.status) {
      if (dto.status === 'inactive') await this._cascadeInactive(id);
      else if (dto.status === 'active') await this._cascadeActive(id);
    }
    return updated;
  }

  async remove(id: number) {
    await this.findOne(id);
    const modelCount = await this.prisma.model.count({ where: { brandId: id } });
    if (modelCount > 0) throw new BadRequestException('Cannot delete brand because models are linked to it');
    return this.prisma.brand.delete({ where: { id } });
  }

  private async _cascadeInactive(brandId: number) {
    await this.prisma.model.updateMany({ where: { brandId, status: 'active' }, data: { status: 'discontinued' } });
    await this.prisma.product.updateMany({ where: { brandId, status: 'active' }, data: { status: 'inactive' } });
    const pIds = (await this.prisma.product.findMany({ where: { brandId }, select: { id: true } })).map(p => p.id);
    if (pIds.length) await this.prisma.variant.updateMany({ where: { productId: { in: pIds }, status: 'active' }, data: { status: 'inactive' } });
  }

  private async _cascadeActive(brandId: number) {
    await this.prisma.model.updateMany({ where: { brandId, status: 'discontinued' }, data: { status: 'active' } });
    await this.prisma.product.updateMany({ where: { brandId, status: 'inactive' }, data: { status: 'active' } });
    const pIds = (await this.prisma.product.findMany({ where: { brandId }, select: { id: true } })).map(p => p.id);
    if (pIds.length) await this.prisma.variant.updateMany({ where: { productId: { in: pIds }, status: 'inactive' }, data: { status: 'active' } });
  }
}