import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSaleDto, SaleStatus, InvoiceStatus } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { AuditLogService } from '../audit-log/audit-log.service';
import { calculateVat, DEFAULT_VAT_RATE } from '../../common/vat.util';

type SaleItemReq = {
  variantId: number;
  vendorId?: number;
  quantity: number;
  salePrice: number;
};

@Injectable()
export class SaleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private get include() {
    return {
      customer: { select: { id: true, name: true, phone: true, email: true } },
      admin:    { select: { id: true, name: true, email: true } },
      saleItems: {
        include: {
          item: {
            include: {
              variant: { include: { product: { include: { brand: true } } } },
              vendor: { select: { id: true, name: true } },
              purchaseItem: {
                include: {
                  purchase: {
                    include: {
                      vendor: { select: { id: true, name: true } }
                    }
                  }
                }
              }
            }
          }
        }
      },
    };
  }

  /* ================= INTERNAL HELPERS ================= */

  /** Picks IN_STOCK items, marks them SOLD and creates SaleItems (with product VAT rate snapshot). */
  private async sellItems(
    tx: Prisma.TransactionClient,
    saleId: number,
    items: SaleItemReq[],
    touchedVariants: Set<number>,
  ) {
    for (const itemReq of items) {
      touchedVariants.add(itemReq.variantId);

      const where: any = { variantId: itemReq.variantId, status: 'IN_STOCK' };
      if (itemReq.vendorId) where.vendorId = Number(itemReq.vendorId);

      const availableItems = await tx.item.findMany({
        where,
        take: itemReq.quantity,
        include: { variant: { select: { product: { select: { vatRate: true } } } } },
      });

      if (availableItems.length < itemReq.quantity) {
        throw new BadRequestException(`Quantity is not available in stock for variant #${itemReq.variantId}`);
      }

      for (const item of availableItems) {
        await tx.item.update({
          where: { id: item.id },
          data: { status: 'SOLD', soldAt: new Date() },
        });

        await tx.saleItem.create({
          data: {
            saleId,
            itemId: item.id,
            salePrice: itemReq.salePrice,
            price: itemReq.salePrice,
            vatRate: item.variant?.product?.vatRate ?? DEFAULT_VAT_RATE,
          },
        });
      }
    }
  }

  /** Recalculates VAT for every SaleItem of the sale and writes the totals on the Sale. */
  private async applyVat(
    tx: Prisma.TransactionClient,
    saleId: number,
    discountInput: number,
    pricesIncludeVat: boolean,
  ) {
    const saleItems = await tx.saleItem.findMany({ where: { saleId }, orderBy: { id: 'asc' } });
    if (saleItems.length === 0) return;

    const calc = calculateVat(
      saleItems.map((si) => ({ base: Number(si.salePrice), rate: Number(si.vatRate) })),
      discountInput,
      pricesIncludeVat,
    );

    for (let i = 0; i < saleItems.length; i++) {
      const u = calc.units[i];
      await tx.saleItem.update({
        where: { id: saleItems[i].id },
        data: { netAmount: u.net, vatAmount: u.vat, grossAmount: u.gross },
      });
    }

    await tx.sale.update({
      where: { id: saleId },
      data: {
        subtotal: calc.subtotal,
        discountAmount: calc.discount,
        taxAmount: calc.vat,
        grandTotal: calc.grandTotal,
        total: calc.grandTotal,
        pricesIncludeVat,
      },
    });
  }

  private async recalcStock(tx: Prisma.TransactionClient, variantIds: Iterable<number>) {
    for (const variantId of variantIds) {
      const count = await tx.item.count({ where: { variantId, status: 'IN_STOCK' } });
      const soldCount = await tx.item.count({ where: { variantId, status: 'SOLD' } });

      await tx.stockSummary.upsert({
        where: { variantId },
        update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
        create: { variantId, quantity: count, soldStock: soldCount },
      });
    }
  }

  /* ================= CREATE ================= */

  async create(dto: CreateSaleDto) {
    /* Validate customer (optional for walk-in) */
    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException(`Customer #${dto.customerId} not found`);
    }

    const hasItems = !!dto.items && dto.items.length > 0;
    const pricesIncludeVat = dto.pricesIncludeVat ?? false;

    /* Legacy totals (only used when no items are sent) */
    const legacySubtotal = dto.subtotal ?? 0;
    const legacyTax = dto.taxAmount ?? 0;
    const legacyDiscount = dto.discountAmount ?? 0;
    const legacyGrand = dto.grandTotal ?? legacySubtotal - legacyDiscount + legacyTax;

    const result = await this.prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({
        data: {
          customerId:     dto.customerId     ?? null,
          adminId:        dto.adminId        ?? null,
          saleDate:       dto.saleDate       ? new Date(dto.saleDate) : new Date(),
          subtotal:       hasItems ? 0 : legacySubtotal,
          taxAmount:      hasItems ? 0 : legacyTax,
          discountAmount: hasItems ? 0 : legacyDiscount,
          grandTotal:     hasItems ? 0 : legacyGrand,
          pricesIncludeVat,
          paidAmount:     dto.paidAmount     ?? 0,
          paymentMode:    dto.paymentMode    ?? 'cash',
          status:         dto.status         ?? SaleStatus.COMPLETED,
          invoiceStatus:  dto.invoiceStatus  ?? InvoiceStatus.PENDING,
          remarks:        dto.remarks        ?? null,
        },
      });

      if (hasItems) {
        const touched = new Set<number>();
        await this.sellItems(tx, sale.id, dto.items!, touched);
        await this.applyVat(tx, sale.id, dto.discountAmount ?? 0, pricesIncludeVat);
        await this.recalcStock(tx, touched);
      }

      return tx.sale.findUnique({
        where: { id: sale.id },
        include: this.include,
      });
    }, { timeout: 20000 });

    await this.auditLog.log({
      adminId: dto.adminId,
      action: 'CREATE',
      entity: 'Sale',
      entityId: result?.id,
      description: `Created Sale #${result?.id} (Grand Total: £${result?.grandTotal}, VAT: £${result?.taxAmount})`,
      details: {
        customerId: dto.customerId,
        grandTotal: Number(result?.grandTotal ?? 0),
        vatAmount: Number(result?.taxAmount ?? 0),
        itemsCount: dto.items?.length || 0,
      },
    });

    return result;
  }

  /* ================= READ ALL ================= */

  async findAll(filters?: {
    customerId?:    number;
    status?:        string;
    invoiceStatus?: string;
    fromDate?:      string;
    toDate?:        string;
    variantId?:     number;
    limit?:         number;
  }) {
    return this.prisma.sale.findMany({
      where: {
        ...(filters?.customerId    && { customerId:    filters.customerId }),
        ...(filters?.status        && { status:        filters.status }),
        ...(filters?.invoiceStatus && { invoiceStatus: filters.invoiceStatus }),
        ...(filters?.variantId     && { saleItems: { some: { item: { variantId: filters.variantId } } } }),
        ...(filters?.fromDate || filters?.toDate
          ? {
              saleDate: {
                ...(filters?.fromDate && { gte: new Date(filters.fromDate) }),
                ...(filters?.toDate   && { lte: new Date(filters.toDate) }),
              },
            }
          : {}),
      },
      include: this.include,
      orderBy: { id: 'desc' },
      take: filters?.limit,
    });
  }

  /* ================= READ ONE ================= */

  async findOne(id: number) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: this.include,
    });
    if (!sale) throw new NotFoundException(`Sale #${id} not found`);
    return sale;
  }

  /* ================= UPDATE ================= */

  async update(id: number, dto: UpdateSaleDto) {
    const sale = await this.findOne(id);

    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException(`Customer #${dto.customerId} not found`);
    }

    const pricesIncludeVat = dto.pricesIncludeVat ?? sale.pricesIncludeVat;
    const willHaveItems = dto.items ? dto.items.length > 0 : sale.saleItems.length > 0;

    /* Stored discount is NET; convert back to the entry basis if the sale was gross-priced */
    const netSum = sale.saleItems.reduce((s, i) => s + Number(i.netAmount), 0);
    const grossSum = sale.saleItems.reduce((s, i) => s + Number(i.grossAmount), 0);
    const fallbackDiscount =
      sale.pricesIncludeVat && netSum > 0
        ? (Number(sale.discountAmount) * grossSum) / netSum
        : Number(sale.discountAmount);
    const discountInput = dto.discountAmount ?? fallbackDiscount;

    return this.prisma.$transaction(async (tx) => {
      // 1. Update basic fields (totals are server-calculated whenever the sale has items)
      await tx.sale.update({
        where: { id },
        data: {
          ...(dto.customerId !== undefined && { customerId: dto.customerId ?? null }),
          ...(dto.saleDate !== undefined && { saleDate: new Date(dto.saleDate) }),
          ...(!willHaveItems && dto.subtotal !== undefined && { subtotal: dto.subtotal }),
          ...(!willHaveItems && dto.taxAmount !== undefined && { taxAmount: dto.taxAmount }),
          ...(!willHaveItems && dto.discountAmount !== undefined && { discountAmount: dto.discountAmount }),
          ...(!willHaveItems && dto.grandTotal !== undefined && { grandTotal: dto.grandTotal }),
          ...(dto.pricesIncludeVat !== undefined && { pricesIncludeVat: dto.pricesIncludeVat }),
          ...(dto.paidAmount !== undefined && { paidAmount: dto.paidAmount }),
          ...(dto.paymentMode !== undefined && { paymentMode: dto.paymentMode }),
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.invoiceStatus !== undefined && { invoiceStatus: dto.invoiceStatus }),
          ...(dto.remarks !== undefined && { remarks: dto.remarks }),
        },
      });

      // 2. Reconcile items
      const touched = new Set<number>();
      if (dto.items) {
        for (const saleItem of sale.saleItems) {
          touched.add(saleItem.item.variantId);
          await tx.item.update({
            where: { id: saleItem.itemId },
            data: { status: 'IN_STOCK', soldAt: null },
          });
          await tx.saleItem.delete({ where: { id: saleItem.id } });
        }

        await this.sellItems(tx, id, dto.items, touched);
      }

      // 3. Recalculate VAT when items / discount / VAT mode changed
      if (
        willHaveItems &&
        (dto.items || dto.discountAmount !== undefined || dto.pricesIncludeVat !== undefined)
      ) {
        await this.applyVat(tx, id, discountInput, pricesIncludeVat);
      }

      // 4. Stock
      await this.recalcStock(tx, touched);

      return tx.sale.findUnique({
        where: { id },
        include: this.include,
      });
    }, { timeout: 20000 });
  }

  /* ================= DELETE ================= */

  async remove(id: number) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: { saleItems: { include: { item: true } } },
    });
    if (!sale) throw new NotFoundException(`Sale #${id} not found`);

    await this.prisma.$transaction(async (tx) => {
      const touched = new Set<number>();

      for (const saleItem of sale.saleItems) {
        await tx.item.update({
          where: { id: saleItem.itemId },
          data: { status: 'IN_STOCK', soldAt: null },
        });
        if (saleItem.item.variantId) touched.add(saleItem.item.variantId);
      }

      await this.recalcStock(tx, touched);
      await tx.sale.delete({ where: { id } });
    }, { timeout: 20000 });

    return { message: 'Sale deleted successfully' };
  }

  /* ================= SUMMARY ================= */

  async summary(fromDate?: string, toDate?: string) {
    const sales = await this.findAll({ fromDate, toDate });
    const totalRevenue = sales.reduce((s, x) => s + Number(x.grandTotal ?? 0), 0);
    const totalPaid    = sales.reduce((s, x) => s + Number(x.paidAmount  ?? 0), 0);
    const totalVat     = sales.reduce((s, x) => s + Number(x.taxAmount   ?? 0), 0);
    const totalNet     = sales.reduce((s, x) => s + Number(x.subtotal ?? 0) - Number(x.discountAmount ?? 0), 0);
    const totalDue     = totalRevenue - totalPaid;
    return {
      totalSales: sales.length,
      totalRevenue,   // VAT-inclusive
      totalNet,       // VAT-exclusive
      totalVat,       // output VAT collected
      totalPaid,
      totalDue,
    };
  }
}