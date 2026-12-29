import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCustomerDto) {
    if (dto.phone) {
      const existing = await this.prisma.customer.findUnique({ where: { phone: dto.phone } });
      if (existing) throw new ConflictException('Customer with this phone already exists');
    }

    return this.prisma.customer.create({
      data: {
        name:    dto.name,
        phone:   dto.phone   ?? null,
        email:   dto.email   ?? null,
        address: dto.address ?? null,
        status:  dto.status  ?? 'active',
      },
    });
  }

  async findAll(search?: string) {
    return this.prisma.customer.findMany({
      where: search
        ? {
            OR: [
              { name:  { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { sales: true, notes: true } },
      },
    });
  }

  async findOne(id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        sales: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { saleItems: { include: { item: true } }, payments: true },
        },
        notes: { orderBy: { createdAt: 'desc' } },
        _count: { select: { sales: true } },
      },
    });
    if (!customer) throw new NotFoundException(`Customer #${id} not found`);
    return customer;
  }

  async update(id: number, dto: UpdateCustomerDto) {
    await this.findOne(id);

    if (dto.phone) {
      const existing = await this.prisma.customer.findFirst({
        where: { phone: dto.phone, NOT: { id } },
      });
      if (existing) throw new ConflictException('Phone number already in use');
    }

    return this.prisma.customer.update({
      where: { id },
      data: {
        ...(dto.name    !== undefined && { name:    dto.name }),
        ...(dto.phone   !== undefined && { phone:   dto.phone }),
        ...(dto.email   !== undefined && { email:   dto.email }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.status  !== undefined && { status:  dto.status }),
      },
    });
  }

  async toggleStatus(id: number) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException(`Customer #${id} not found`);

    const newStatus = customer.status === 'active' ? 'inactive' : 'active';
    return this.prisma.customer.update({
      where: { id },
      data: { status: newStatus },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.customer.delete({ where: { id } });
  }

  async getBalances() {
    const customers = await this.prisma.customer.findMany({
      include: {
        sales: {
          select: { grandTotal: true, paidAmount: true }
        }
      },
      orderBy: { name: 'asc' }
    });

    return customers.map(c => {
      const totalPurchases = c.sales.reduce((sum, s) => sum + Number(s.grandTotal || 0), 0);
      const totalPaid = c.sales.reduce((sum, s) => sum + Number(s.paidAmount || 0), 0);
      // Clean up the sales array from response
      const { sales, ...rest } = c;
      return {
        ...rest,
        totalPurchases,
        totalPaid,
        balance: totalPurchases - totalPaid,
      };
    });
  }

  async addPayment(id: number, dto: { amount: number; paymentMode?: string; reference?: string; remarks?: string }) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException(`Customer #${id} not found`);

    const payment = await this.prisma.customerPayment.create({
      data: {
        customerId: id,
        amount: dto.amount,
        paymentMode: dto.paymentMode || 'cash',
        reference: dto.reference || null,
        remarks: dto.remarks || null,
      },
    });

    let unapplied = Number(dto.amount);
    const pendingSales = await this.prisma.sale.findMany({
      where: { customerId: id },
      orderBy: { saleDate: 'asc' },
    });

    for (const sale of pendingSales) {
      if (unapplied <= 0) break;
      const due = Number(sale.grandTotal) - Number(sale.paidAmount);
      if (due > 0) {
        const toPay = Math.min(unapplied, due);
        await this.prisma.sale.update({
          where: { id: sale.id },
          data: { paidAmount: { increment: toPay } },
        });
        unapplied -= toPay;
      }
    }

    return payment;
  }

  async getLedger(id: number) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException(`Customer #${id} not found`);

    const [sales, customPayments] = await Promise.all([
      this.prisma.sale.findMany({
        where: { customerId: id },
        include: {
          saleItems: { 
            include: { 
              item: { 
                include: { 
                  variant: { 
                    include: { 
                      product: true,
                      attributeValues: { include: { option: true } }
                    } 
                  } 
                } 
              } 
            } 
          }
        },
        orderBy: { saleDate: 'asc' }
      }),
      this.prisma.customerPayment.findMany({
        where: { customerId: id },
        orderBy: { paymentDate: 'asc' }
      })
    ]);

    const totalSales = sales.reduce((sum, s) => sum + Number(s.grandTotal || 0), 0);
    const directSalesPaid = sales.reduce((sum, s) => sum + Number(s.paidAmount || 0), 0);
    const customPaid = customPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalPaid = directSalesPaid + customPaid;
    const balance = totalSales - totalPaid;

    let runningBalance = 0;
    const ledger: any[] = [];

    sales.forEach(s => {
      const debit = Number(s.grandTotal || 0);
      const credit = Number(s.paidAmount || 0);
      runningBalance += (debit - credit);

      const itemCounts = new Map<string, number>();
      s.saleItems.forEach(si => {
        const v = si.item?.variant;
        if (!v) {
          itemCounts.set('Item', (itemCounts.get('Item') || 0) + 1);
          return;
        }
        const attrs = v.attributeValues?.map(av => av.option?.value || av.value).filter(Boolean).join(', ');
        const label = `${v.name || 'Item'} (${v.sku || 'N/A'})${attrs ? ` [${attrs}]` : ''}`;
        itemCounts.set(label, (itemCounts.get(label) || 0) + 1);
      });

      const itemsDesc = Array.from(itemCounts.entries())
        .map(([name, count]) => (count > 1 ? `${name} × ${count}` : name))
        .join(', ');

      ledger.push({
        id: `sale-${s.id}`,
        type: 'SALE',
        date: s.saleDate,
        description: `Sale #${s.id}: ${itemsDesc || 'Items Sold'}`,
        debit,
        credit,
        paymentMode: credit > 0 ? s.paymentMode : '',
        runningBalance
      });
    });

    customPayments.forEach(p => {
      const credit = Number(p.amount || 0);
      runningBalance -= credit;
      ledger.push({
        id: `payment-${p.id}`,
        type: 'PAYMENT',
        date: p.paymentDate,
        description: `Direct Payment Received${p.remarks ? ` (${p.remarks})` : ''}`,
        debit: 0,
        credit,
        paymentMode: p.paymentMode,
        runningBalance
      });
    });

    ledger.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return {
      customer,
      summary: {
        totalSales,
        totalPaid,
        balance,
      },
      ledger
    };
  }
}