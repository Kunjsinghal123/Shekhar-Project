import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';

@Injectable()
export class ItemService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      variant: {
        include: {
          product: { select: { id: true, name: true, brandId: true, brand: { select: { id: true, name: true } } } },
          attributeValues: { include: { attribute: true, option: true } },
        },
      },
      vendor:     { select: { id: true, name: true } },
      customer:   { select: { id: true, name: true, phone: true } },
      attributes: { include: { attribute: true } },
      purchaseItem: {
        include: {
          purchase: {
            include: {
              vendor: { select: { id: true, name: true } },
              customer: { select: { id: true, name: true, phone: true } },
              customerOrder: { select: { id: true, orderNo: true, priority: true } },
            },
          },
        },
      },
      saleItem: {
        include: {
          sale: {
            include: {
              customer: { select: { id: true, name: true, phone: true } },
            },
          },
        },
      },
    };
  }

  async findAll(filters: { variantId?: number; status?: string } = {}) {
    return this.prisma.item.findMany({
      where: {
        ...(filters.variantId  && { variantId:  filters.variantId }),
        ...(filters.status     && { status:     filters.status as any }),
      },
      include: this.include,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.item.findUnique({ where: { id }, include: this.include });
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }

  async create(dto: CreateItemDto) {
    const variant = await this.prisma.variant.findUnique({ where: { id: dto.variantId } });
    if (!variant) throw new NotFoundException('Variant not found');

    let finalSerialNo = dto.serialNo;
    if (!finalSerialNo) {
      // Auto-generate a Tracking No. if not provided
      const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
      finalSerialNo = `TRK-${Date.now().toString().slice(-6)}-${randomStr}`;
    } else {
      const existing = await this.prisma.item.findUnique({ where: { serialNo: finalSerialNo } });
      if (existing) throw new ConflictException(`Item with serial number '${finalSerialNo}' already exists`);
    }

    const attributeEntries: { code: string; value: string }[] = [
      ...(dto.attributes ?? []),
    ];

    return this.prisma.item.create({
      data: {
        serialNo:      finalSerialNo,
        variantId:     dto.variantId,
        purchasePrice: dto.purchasePrice ?? null,
        salePrice:     dto.salePrice     ?? null,
        customerId:    dto.customerId    ?? null,
        status:        dto.status        ?? 'IN_STOCK',
        attributes: attributeEntries.length
          ? {
              create: await Promise.all(
                attributeEntries.map(async (a) => {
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

  async update(id: number, dto: UpdateItemDto) {
    await this.findOne(id);

    if (dto.serialNo) {
      const existing = await this.prisma.item.findFirst({ where: { serialNo: dto.serialNo, NOT: { id } } });
      if (existing) throw new ConflictException('Serial number already in use');
    }

    // Remove IMEI logic

    return this.prisma.item.update({
      where: { id },
      data: {
        ...(dto.serialNo      !== undefined && { serialNo:      dto.serialNo }),
        ...(dto.variantId     !== undefined && { variantId:     dto.variantId }),
        ...(dto.purchasePrice !== undefined && { purchasePrice: dto.purchasePrice }),
        ...(dto.salePrice     !== undefined && { salePrice:     dto.salePrice }),
        ...(dto.customerId    !== undefined && { customerId:    dto.customerId }),
        ...(dto.status        !== undefined && { status:        dto.status }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.item.delete({ where: { id } });
  }
}