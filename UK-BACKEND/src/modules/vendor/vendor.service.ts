import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';

@Injectable()
export class VendorService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      _count:   { select: { purchases: true } },
    };
  }

  async findAll(search?: string) {
    return this.prisma.vendor.findMany({
      where: search
        ? {
            OR: [
              { name:  { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: this.include,
    });
  }

  async findOne(id: number) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: this.include,
    });
    if (!vendor) throw new NotFoundException(`Vendor #${id} not found`);
    return vendor;
  }

  async create(dto: CreateVendorDto) {
    return this.prisma.vendor.create({
      data: {
        name:       dto.name,
        phone:      dto.phone      ?? null,
        email:      dto.email      ?? null,
        address:    dto.address    ?? null,
        type:       dto.type       ?? 'BULK',
        vatNo:      dto.vatNo      ?? null,
        status:     dto.status     ?? 'active',
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateVendorDto) {
    await this.findOne(id);

    return this.prisma.vendor.update({
      where: { id },
      data: {
        ...(dto.name       !== undefined && { name:       dto.name }),
        ...(dto.phone      !== undefined && { phone:      dto.phone }),
        ...(dto.email      !== undefined && { email:      dto.email }),
        ...(dto.address    !== undefined && { address:    dto.address }),
        ...(dto.type       !== undefined && { type:       dto.type }),
        ...(dto.vatNo      !== undefined && { vatNo:      dto.vatNo }),
        ...(dto.status     !== undefined && { status:     dto.status }),
      },
      include: this.include,
    });
  }

  async toggleStatus(id: number) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException(`Vendor #${id} not found`);

    const newStatus = vendor.status === 'active' ? 'inactive' : 'active';
    return this.prisma.vendor.update({
      where: { id },
      data:  { status: newStatus },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.vendor.delete({ where: { id } });
  }

  async addPayment(id: number, dto: { amount: number; paymentMode?: string; reference?: string; remarks?: string }) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException(`Vendor #${id} not found`);

    const payment = await this.prisma.vendorPayment.create({
      data: {
        vendorId: id,
        amount: dto.amount,
        paymentMode: dto.paymentMode || 'cash',
        reference: dto.reference || null,
        remarks: dto.remarks || null,
      },
    });

    let unapplied = Number(dto.amount);
    const pendingPurchases = await this.prisma.purchase.findMany({
      where: { vendorId: id },
      orderBy: { purchaseDate: 'asc' },
    });

    for (const p of pendingPurchases) {
      if (unapplied <= 0) break;
      const due = Number(p.totalAmount) - Number(p.paidAmount);
      if (due > 0) {
        const toPay = Math.min(unapplied, due);
        await this.prisma.purchase.update({
          where: { id: p.id },
          data: { paidAmount: { increment: toPay } },
        });
        unapplied -= toPay;
      }
    }

    return payment;
  }

  async getLedger(id: number) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException(`Vendor #${id} not found`);

    const [purchases, customPayments] = await Promise.all([
      this.prisma.purchase.findMany({
        where: { vendorId: id },
        include: {
          purchaseItems: {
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
        orderBy: { purchaseDate: 'asc' }
      }),
      this.prisma.vendorPayment.findMany({
        where: { vendorId: id },
        orderBy: { paymentDate: 'asc' }
      })
    ]);

    // totalAmount is VAT-inclusive — that is what we actually owe the vendor
    const totalPurchases = purchases.reduce((sum, p) => sum + Number(p.totalAmount || 0), 0);
    const directPaid = purchases.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
    const customPaid = customPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalPaid = directPaid + customPaid;
    const balance = totalPurchases - totalPaid;

    let runningBalance = 0;
    const ledger: any[] = [];

    purchases.forEach(p => {
      const credit = Number(p.totalAmount || 0); // Credit = we owe vendor
      const debit = Number(p.paidAmount || 0);    // Debit = we paid vendor
      runningBalance += (credit - debit);

      const itemCounts = new Map<string, number>();
      p.purchaseItems.forEach(pi => {
        const v = pi.item?.variant;
        if (!v) {
          const qty = pi.quantity || 1;
          itemCounts.set('Purchase Item', (itemCounts.get('Purchase Item') || 0) + qty);
          return;
        }
        const attrs = v.attributeValues?.map(av => av.option?.value || av.value).filter(Boolean).join(', ');
        const label = `${v.name || 'Item'} (${v.sku || 'N/A'})${attrs ? ` [${attrs}]` : ''}`;
        const qty = pi.quantity || 1;
        itemCounts.set(label, (itemCounts.get(label) || 0) + qty);
      });

      const itemsDesc = Array.from(itemCounts.entries())
        .map(([name, count]) => (count > 1 ? `${name} × ${count}` : name))
        .join(', ');

      ledger.push({
        id: `purchase-${p.id}`,
        type: 'PURCHASE',
        date: p.purchaseDate,
        description: `Purchase #${p.id} (Inv: ${p.invoiceNo || 'N/A'}): ${itemsDesc || 'Items Purchased'}`,
        debit,
        credit,
        paymentMode: debit > 0 ? p.paymentMode : '',
        runningBalance
      });
    });

    customPayments.forEach(p => {
      const debit = Number(p.amount || 0);
      runningBalance -= debit;
      ledger.push({
        id: `payment-${p.id}`,
        type: 'PAYMENT',
        date: p.paymentDate,
        description: `Payment Made to Vendor${p.remarks ? ` (${p.remarks})` : ''}`,
        debit,
        credit: 0,
        paymentMode: p.paymentMode,
        runningBalance
      });
    });

    ledger.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return {
      vendor,
      summary: {
        totalPurchases,
        totalPaid,
        balance,
      },
      ledger
    };
  }
}