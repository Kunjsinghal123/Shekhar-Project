import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVariantDto } from './dto/create-variant.dto';
import { UpdateVariantDto } from './dto/update-variant.dto';

@Injectable()
export class VariantService {
  constructor(private readonly prisma: PrismaService) { }

  private get include() {
    return {
      product: { select: { id: true, name: true } },
      attributeValues: { include: { attribute: true, option: true } },
      _count: { select: { items: true } },
    };
  }

  // ── Attributes array ko Prisma create format mein convert karta hai ──────
  private async buildAttributeCreateData(
    attributes: { code: string; optionValue: string }[],
  ) {
    return Promise.all(
      attributes.map(async (a) => {
        const attr = await this.prisma.attribute.findUnique({ where: { code: a.code } });
        if (!attr) throw new BadRequestException(`Attribute '${a.code}' not found`);

        // SELECT type → option dhundo; TEXT/NUMBER etc → value field mein save karo
        if (attr.dataType === 'SELECT' || attr.dataType === 'MULTISELECT') {
          const option = await this.prisma.attributeOption.findFirst({
            where: { attributeId: attr.id, value: a.optionValue },
          });
          if (!option)
            throw new BadRequestException(
              `Option '${a.optionValue}' not found for attribute '${a.code}'`,
            );
          return { attributeId: attr.id, optionId: option.id, value: a.optionValue };
        }

        // Free-text / number attributes — sirf value save karo, optionId null
        return { attributeId: attr.id, optionId: null, value: a.optionValue };
      }),
    );
  }

  async findAll(productId?: number) {
    return this.prisma.variant.findMany({
      where: productId ? { productId } : undefined,
      include: this.include,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const variant = await this.prisma.variant.findUnique({ where: { id }, include: this.include });
    if (!variant) throw new NotFoundException('Variant not found');
    return variant;
  }

  async create(dto: CreateVariantDto) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException('Product not found');

    let sku = dto.sku;
    if (!sku) sku = `SKU-${dto.productId}-${Date.now()}`;

    const attributeCreateData = dto.attributes?.length
      ? await this.buildAttributeCreateData(dto.attributes)
      : [];

    let variantKey = sku;
    if (dto.attributes && dto.attributes.length > 0) {
      variantKey = dto.attributes
        .map((a) => `${a.code}-${a.optionValue}`)
        .sort()
        .join('_')
        .toLowerCase()
        // Replace spaces or special characters with hyphens for a clean key
        .replace(/[^a-z0-9_.-]/g, '-');
    }

    return this.prisma.variant.create({
      data: {
        productId: dto.productId,
        name: dto.name,
        sku,
        variantKey,
        sellingPrice: dto.sellingPrice ?? null,
        costPrice: dto.costPrice ?? null,
        compareAt: dto.mrp ?? null,
        status: dto.status ?? 'active',
        attributeValues: attributeCreateData.length
          ? { create: attributeCreateData }
          : undefined,
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateVariantDto) {
    await this.findOne(id);

    // Scalar fields update karo
    await this.prisma.variant.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.sku !== undefined && { sku: dto.sku }),
        ...(dto.sellingPrice !== undefined && { sellingPrice: dto.sellingPrice }),
        ...(dto.costPrice !== undefined && { costPrice: dto.costPrice }),
        ...(dto.mrp !== undefined && { compareAt: dto.mrp ?? null }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });

    // Attributes agar payload mein hain toh upsert karo
    if (dto.attributes !== undefined) {
      if (dto.attributes.length === 0) {
        // Empty array → sab attributes hata do
        await this.prisma.variantAttributeValue.deleteMany({ where: { variantId: id } });
      } else {
        const attrData = await this.buildAttributeCreateData(dto.attributes);

        // Har attribute ke liye: hai toh update, nahi hai toh create
        await Promise.all(
          attrData.map((a) =>
            this.prisma.variantAttributeValue.upsert({
              where: { variantId_attributeId: { variantId: id, attributeId: a.attributeId } },
              create: { variantId: id, ...a },
              update: { optionId: a.optionId, value: a.value },
            }),
          ),
        );

        // Jo attributes naye payload mein nahi hain unhe delete karo
        const keptAttributeIds = attrData.map((a) => a.attributeId);
        await this.prisma.variantAttributeValue.deleteMany({
          where: {
            variantId: id,
            attributeId: { notIn: keptAttributeIds },
          },
        });
      }
    }

    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.variant.delete({ where: { id } });
  }
}