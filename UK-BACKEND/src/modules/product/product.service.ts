import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      model:    { select: { id: true, name: true } },
      brand:    { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      images:   { orderBy: { sortOrder: 'asc' as const } },
      variants: {
        include: {
          attributeValues: {
            include: { attribute: true, option: true }, // ✅ VariantAttributeValue HAS option relation
          },
          _count: { select: { items: true } },
        },
      },
      attributes: {
        include: { attribute: true }, // ✅ FIXED: removed option:true — ProductAttributeValue has NO option relation
      },
    };
  }

  async findAll(page = 1, limit = 20, showAll = true) {
    const where = showAll ? {} : { status: 'active' };
    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: this.include,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id }, include: this.include });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({ where: { slug }, include: this.include });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto) {
    if (dto.modelId) {
      const model = await this.prisma.model.findUnique({ where: { id: dto.modelId } });
      if (!model) throw new NotFoundException('Model not found');
    }

    let slug = slugify(dto.name);
    const existing = await this.prisma.product.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    return this.prisma.product.create({
      data: {
        modelId:     dto.modelId    ?? null,
        categoryId:  dto.categoryId ?? null,
        brandId:     dto.brandId    ?? null,
        name:        dto.name,
        slug,
        description: dto.description ?? null,
        basePrice:   dto.basePrice   ?? null,
        ...(dto.vatRate !== undefined && { vatRate: dto.vatRate }),
        status:      dto.status      ?? 'active',
        attributes: dto.attributes?.length
          ? {
              create: await Promise.all(
                dto.attributes.map(async (a) => {
                  const attr = await this.prisma.attribute.findUnique({ where: { code: a.code } });
                  if (!attr) throw new BadRequestException(`Attribute '${a.code}' not found`);
                  return { attributeId: attr.id, value: a.value };
                }),
              ),
            }
          : undefined,
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: {
        ...(dto.modelId     !== undefined && { modelId:     dto.modelId }),
        ...(dto.categoryId  !== undefined && { categoryId:  dto.categoryId  ?? null }),
        ...(dto.brandId     !== undefined && { brandId:     dto.brandId     ?? null }),
        ...(dto.name        !== undefined && { name:        dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.basePrice   !== undefined && { basePrice:   dto.basePrice }),
        ...(dto.vatRate     !== undefined && { vatRate:     dto.vatRate }),
        ...(dto.status      !== undefined && { status:      dto.status }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.product.delete({ where: { id } });
  }
}