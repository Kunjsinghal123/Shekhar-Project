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

  async getLedger(id: number) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException(`Customer #${id} not found`);

    const sales = await this.prisma.sale.findMany({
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
    });

    let runningBalance = 0;
    const ledger = sales.map(s => {
      const debit = Number(s.grandTotal || 0);
      const credit = Number(s.paidAmount || 0);
      runningBalance += (debit - credit);

      const itemsDesc = s.saleItems.map(si => {
        const v = si.item?.variant;
        if (!v) return 'Item';
        
        const attrs = v.attributeValues?.map(av => av.option?.value || av.value).filter(Boolean).join(', ');
        return `${v.name} (${v.sku})${attrs ? ` [${attrs}]` : ''}`;
      }).join(', ');

      return {
        id: s.id,
        date: s.saleDate,
        description: itemsDesc || 'Sale',
        debit,
        credit,
        paymentMode: credit > 0 ? s.paymentMode : '',
        runningBalance
      };
    });

    return {
      customer,
      ledger
    };
  }
}