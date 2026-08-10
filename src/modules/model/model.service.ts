import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';

function slugify(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function uniqueSlug(base: string, prisma: PrismaService, excludeId?: number): Promise<string> {
  let slug = slugify(base);
  let counter = 0;
  while (true) {
    const candidate = counter === 0 ? slug : `${slug}-${counter}`;
    const existing = await prisma.model.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    counter++;
  }
}

@Injectable()
export class ModelService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      brand:    { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
    };
  }

  async findAll(page = 1, limit = 100, brandId?: number, showAll = true) {
    return this.prisma.model.findMany({
      where: {
        ...(brandId   && { brandId }),
        ...(!showAll  && { status: 'active' }),
      },
      skip:    (page - 1) * limit,
      take:    limit,
      include: this.include,
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const model = await this.prisma.model.findUnique({ where: { id }, include: this.include });
    if (!model) throw new NotFoundException('Model not found');
    return model;
  }

  async create(dto: CreateModelDto) {
    const brand = await this.prisma.brand.findUnique({ where: { id: dto.brandId } });
    if (!brand) throw new NotFoundException('Brand not found');

    const existing = await this.prisma.model.findFirst({ where: { brandId: dto.brandId, name: dto.name } });
    if (existing) throw new ConflictException('Model with this name already exists for this brand');

    const slug = await uniqueSlug(dto.name, this.prisma);

    // FIX: Use only scalar IDs (UncheckedCreateInput) — avoids XOR conflict
    // where using brandId scalar alongside a brand:{connect} relation causes TS error
    return this.prisma.model.create({
      data: {
        brandId:    dto.brandId,
        categoryId: dto.categoryId ?? null,
        name:       dto.name,
        slug,
        launchYear: dto.launchYear ?? null,
        status:     dto.status     ?? 'active',
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateModelDto) {
    await this.findOne(id);
    const slug = dto.name ? await uniqueSlug(dto.name, this.prisma, id) : undefined;
    return this.prisma.model.update({
      where: { id },
      data: {
        ...(dto.brandId    !== undefined && { brandId:    dto.brandId }),
        ...(dto.categoryId !== undefined && { categoryId: dto.categoryId ?? null }),
        ...(dto.name       !== undefined && { name:       dto.name }),
        ...(slug                         && { slug }),
        ...(dto.launchYear !== undefined && { launchYear: dto.launchYear ?? null }),
        ...(dto.status     !== undefined && { status:     dto.status }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.model.delete({ where: { id } });
  }
}