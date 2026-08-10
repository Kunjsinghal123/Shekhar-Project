import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StockSummaryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Get stock count grouped by variant + location */
  async findAll(locationId?: number, variantId?: number) {
    return this.prisma.stockSummary.findMany({
      where: {
        ...(locationId && { locationId }),
        ...(variantId  && { variantId }),
      },
      include: {
        variant: {
          include: {
            product: { include: { brand: true } },
          },
        },
        location: { select: { id: true, name: true } },
      },
      orderBy: [{ locationId: 'asc' }, { variantId: 'asc' }],
    });
  }

  /** Recalculate and upsert stock summary for a variant+location */
  async recalculate(variantId: number, locationId: number) {
    const count = await this.prisma.item.count({
      where: { variantId, locationId, status: 'IN_STOCK' },
    });

    return this.prisma.stockSummary.upsert({
      where: { variantId_locationId: { variantId, locationId } },
      update: { quantity: count, updatedAt: new Date() },
      create: { variantId, locationId, quantity: count },
      include: {
        variant:  { include: { product: true } },
        location: { select: { id: true, name: true } },
      },
    });
  }

  /** Recalculate ALL stock summaries (heavy — use sparingly) */
  async recalculateAll() {
    const items = await this.prisma.item.groupBy({
      by: ['variantId', 'locationId'],
      where: { status: 'IN_STOCK', locationId: { not: null } },
      _count: { id: true },
    });

    const results = [];
    for (const item of items) {
      if (!item.locationId) continue;
      const r = await this.prisma.stockSummary.upsert({
        where: {
          variantId_locationId: {
            variantId:  item.variantId,
            locationId: item.locationId,
          },
        },
        update: { quantity: item._count.id, updatedAt: new Date() },
        create: {
          variantId:  item.variantId,
          locationId: item.locationId,
          quantity:   item._count.id,
        },
      });
      results.push(r);
    }

    return { updated: results.length, results };
  }
}