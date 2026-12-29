import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StockSummaryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Get stock count grouped by variant */
  async findAll(variantId?: number) {
    return this.prisma.stockSummary.findMany({
      where: {
        ...(variantId && { variantId }),
      },
      include: {
        variant: {
          include: {
            product: { include: { brand: true } },
          },
        },
      },
      orderBy: { variantId: 'asc' },
    });
  }

  /** Recalculate and upsert stock summary for a variant */
  async recalculate(variantId: number) {
    const count = await this.prisma.item.count({
      where: { variantId, status: 'IN_STOCK' },
    });

    return this.prisma.stockSummary.upsert({
      where: { variantId },
      update: { quantity: count, updatedAt: new Date() },
      create: { variantId, quantity: count },
      include: {
        variant: { include: { product: true } },
      },
    });
  }

  /** Recalculate ALL stock summaries (heavy — use sparingly) */
  async recalculateAll() {
    const items = await this.prisma.item.groupBy({
      by: ['variantId'],
      where: { status: 'IN_STOCK' },
      _count: { id: true },
    });

    const results = [];
    for (const item of items) {
      const r = await this.prisma.stockSummary.upsert({
        where: {
          variantId: item.variantId,
        },
        update: { quantity: item._count.id, updatedAt: new Date() },
        create: {
          variantId: item.variantId,
          quantity:  item._count.id,
        },
      });
      results.push(r);
    }

    return { updated: results.length, results };
  }
}