import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DailySalesService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      location: { select: { id: true, name: true } },
    };
  }

  async findAll(locationId?: number, fromDate?: string, toDate?: string) {
    return this.prisma.dailySale.findMany({
      where: {
        ...(locationId && { locationId }),
        ...(fromDate || toDate
          ? {
              date: {
                ...(fromDate && { gte: new Date(fromDate) }),
                ...(toDate   && { lte: new Date(toDate) }),
              },
            }
          : {}),
      },
      include: this.include,
      orderBy: { date: 'desc' },
    });
  }

  async findOne(id: number) {
    const record = await this.prisma.dailySale.findUnique({
      where: { id },
      include: this.include,
    });
    if (!record) throw new NotFoundException(`DailySale #${id} not found`);
    return record;
  }

  async findByDate(date: string, locationId?: number) {
    return this.prisma.dailySale.findMany({
      where: {
        date: new Date(date),
        ...(locationId && { locationId }),
      },
      include: this.include,
    });
  }

  /** Aggregate today's sales and upsert into daily_sales */
  async aggregateForDate(date: string, locationId: number) {
    const from = new Date(date);
    from.setHours(0, 0, 0, 0);
    const to = new Date(date);
    to.setHours(23, 59, 59, 999);

    const sales = await this.prisma.sale.findMany({
      where: {
        locationId,
        createdAt: { gte: from, lte: to },
      },
      include: { payments: true },
    });

    const totalSales    = sales.reduce((s, x) => s + Number(x.grandTotal ?? 0), 0);
    const totalOrders   = sales.length;
    const totalPayments = sales.flatMap(s => s.payments).reduce((s, p) => s + Number(p.amount), 0);

    return this.prisma.dailySale.upsert({
      where: {
        date_locationId: {
          date: new Date(date),
          locationId,
        },
      },
      update: { totalSales, totalOrders, totalPayments },
      create: {
        date:        new Date(date),
        locationId,
        totalSales,
        totalOrders,
        totalPayments,
      },
      include: this.include,
    });
  }
}