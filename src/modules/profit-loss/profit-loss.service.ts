import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProfitLossDto } from './dto/create-profit-loss.dto';
import { UpdateProfitLossDto } from './dto/update-profit-loss.dto';

@Injectable()
export class ProfitLossService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      location: { select: { id: true, name: true } },
    };
  }

  async create(dto: CreateProfitLossDto) {
    if (dto.locationId) {
      const loc = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!loc) throw new NotFoundException(`Location #${dto.locationId} not found`);
    }

    const netProfit =
      dto.netProfit ??
      (dto.totalRevenue ?? 0) - (dto.totalCost ?? 0) - (dto.totalExpenses ?? 0);

    return this.prisma.profitLoss.create({
      data: {
        date:          new Date(dto.date),
        locationId:    dto.locationId ?? null,
        totalRevenue:  dto.totalRevenue  ?? 0,
        totalCost:     dto.totalCost     ?? 0,
        totalExpenses: dto.totalExpenses ?? 0,
        netProfit,
        notes:         dto.notes ?? null,
      },
      include: this.include,
    });
  }

  async findAll(locationId?: number, fromDate?: string, toDate?: string) {
    return this.prisma.profitLoss.findMany({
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
    const record = await this.prisma.profitLoss.findUnique({
      where: { id },
      include: this.include,
    });
    if (!record) throw new NotFoundException(`ProfitLoss #${id} not found`);
    return record;
  }

  async update(id: number, dto: UpdateProfitLossDto) {
    await this.findOne(id);

    if (dto.locationId) {
      const loc = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!loc) throw new NotFoundException(`Location #${dto.locationId} not found`);
    }

    return this.prisma.profitLoss.update({
      where: { id },
      data: {
        ...(dto.date          !== undefined && { date:          new Date(dto.date) }),
        ...(dto.locationId    !== undefined && { locationId:    dto.locationId ?? null }),
        ...(dto.totalRevenue  !== undefined && { totalRevenue:  dto.totalRevenue }),
        ...(dto.totalCost     !== undefined && { totalCost:     dto.totalCost }),
        ...(dto.totalExpenses !== undefined && { totalExpenses: dto.totalExpenses }),
        ...(dto.netProfit     !== undefined && { netProfit:     dto.netProfit }),
        ...(dto.notes         !== undefined && { notes:         dto.notes }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.profitLoss.delete({ where: { id } });
  }

  /** Auto-calculate P&L for a date range */
  async calculate(fromDate: string, toDate: string, locationId?: number) {
    const from = new Date(fromDate);
    const to   = new Date(toDate);

    const sales = await this.prisma.sale.findMany({
      where: {
        ...(locationId && { locationId }),
        createdAt: { gte: from, lte: to },
      },
      include: { saleItems: { include: { item: true } } },
    });

    const expenses = await this.prisma.otherExpense.findMany({
      where: {
        ...(locationId && { locationId }),
        date: { gte: from, lte: to },
      },
    });

    const totalRevenue  = sales.reduce((s, x) => s + Number(x.grandTotal ?? 0), 0);
    const totalCost     = sales.flatMap(s => s.saleItems).reduce((s, i) => s + Number(i.item?.purchasePrice ?? 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const netProfit     = totalRevenue - totalCost - totalExpenses;

    return { totalRevenue, totalCost, totalExpenses, netProfit, salesCount: sales.length };
  }
}