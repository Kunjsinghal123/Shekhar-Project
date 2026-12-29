import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePurchaseDto, PurchaseItemDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';
import { calculateVat, round2, DEFAULT_VAT_RATE } from '../../common/vat.util';

@Injectable()
export class PurchaseService {
  constructor(private readonly prisma: PrismaService) { }

  private get include() {
    return {
      vendor: { select: { id: true, name: true } },
      customer: { select: { id: true, name: true } },
      customerOrder: { select: { id: true, orderNo: true, status: true, priority: true } },
      purchaseItems: {
        include: {
          item: {
            include: {
              variant: { 
                select: { 
                  id: true, 
                  sku: true, 
                  name: true,
                  product: { select: { name: true } }
                } 
              },
              vendor: { select: { id: true, name: true, phone: true } },
            },
          },
        },
      },
    };
  }

  /* ================= VAT HELPERS ================= */

  private resolveRate(vatApplicable: boolean, productRate?: unknown): number {
    if (!vatApplicable) return 0;
    return productRate !== undefined && productRate !== null ? Number(productRate) : DEFAULT_VAT_RATE;
  }

  /** Net / VAT / gross for ONE unit */
  private unitCost(price: number, rate: number, inclusive: boolean) {
    return calculateVat([{ base: price, rate }], 0, inclusive).units[0];
  }

  /* ================= READ ================= */

  async findAll(params?: { vendorId?: number; status?: string; variantId?: number; limit?: number; fromDate?: string; toDate?: string }) {
    return this.prisma.purchase.findMany({
      where: {
        ...(params?.vendorId && { vendorId: params.vendorId }),
        ...(params?.status && { status: params.status }),
        ...(params?.variantId && { purchaseItems: { some: { item: { variantId: params.variantId } } } }),
        ...(params?.fromDate || params?.toDate
          ? {
              purchaseDate: {
                ...(params?.fromDate && { gte: new Date(params.fromDate) }),
                ...(params?.toDate && { lte: new Date(params.toDate) }),
              },
            }
          : {}),
      },
      include: this.include,
      orderBy: { createdAt: 'desc' },
      take: params?.limit,
    });
  }

  async findOne(id: number) {
    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
      include: this.include,
    });
    if (!purchase) throw new NotFoundException('Purchase not found');
    return purchase;
  }

  /* ================= CREATE ================= */

  async create(dto: CreatePurchaseDto) {
    const items = dto.items ?? [];
    const vatApplicable = dto.vatApplicable ?? true;
    const inclusive = dto.pricesIncludeVat ?? false;

    if (dto.vendorId) {
      const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
      if (!vendor) throw new NotFoundException('Vendor not found');
    }

    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException('Customer not found');
    }

    if (dto.customerOrderId) {
      const customerOrder = await this.prisma.customerOrder.findUnique({ where: { id: dto.customerOrderId } });
      if (!customerOrder) throw new NotFoundException('Customer order not found');
    }

    const rateByVariant = new Map<number, number>();
    for (const pi of items) {
      const variant = await this.prisma.variant.findUnique({
        where: { id: pi.variantId },
        select: { id: true, product: { select: { vatRate: true } } },
      });
      if (!variant) throw new NotFoundException(`Variant #${pi.variantId} not found`);
      rateByVariant.set(pi.variantId, this.resolveRate(vatApplicable, variant.product?.vatRate));
    }

    /* Pre-calculate VAT for every line */
    let netTotal = 0;
    let vatTotal = 0;
    const lines = items.map((pi) => {
      const qty = pi.quantity ?? 1;
      const rate = rateByVariant.get(pi.variantId) ?? 0;
      const u = this.unitCost(pi.purchasePrice, rate, inclusive);
      netTotal += u.net * qty;
      vatTotal += u.vat * qty;
      return { pi, qty, rate, u };
    });
    netTotal = round2(netTotal);
    vatTotal = round2(vatTotal);

    const hasItems = items.length > 0;
    const totalAmount = hasItems ? round2(netTotal + vatTotal) : (dto.totalAmount ?? 0);
    const subtotal = hasItems ? netTotal : totalAmount;
    const vatAmount = hasItems ? vatTotal : 0;

    return this.prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.create({
        data: {
          vendorId: dto.vendorId ?? null,
          customerId: dto.customerId ?? null,
          customerOrderId: dto.customerOrderId ?? null,
          purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : new Date(),
          invoiceNo: dto.invoiceNo ?? null,
          subtotal,
          vatAmount,
          totalAmount,
          pricesIncludeVat: inclusive,
          vatApplicable,
          paidAmount: dto.paidAmount ?? 0,
          paymentMode: dto.paymentMode ?? 'cash',
          status: dto.status ?? 'pending',
          remarks: dto.remarks ?? null,
        },
      });

      for (const { pi, qty, rate, u } of lines) {
        for (let i = 0; i < qty; i++) {
          // Auto-generate a Tracking No.
          const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
          const finalSerialNo = `TRK-${Date.now().toString().slice(-6)}-${randomStr}`;

          const newItem = await tx.item.create({
            data: {
              serialNo: finalSerialNo,
              variantId: pi.variantId,
              purchasePrice: u.net, // net cost — VAT is recoverable, so it is not part of cost
              salePrice: pi.sellingPrice ?? null,
              vendorId: pi.vendorId ?? dto.vendorId ?? null,
              customerId: dto.customerId ?? null,
              status: 'IN_STOCK',
            },
          });

          await tx.purchaseItem.create({
            data: {
              purchaseId: purchase.id,
              itemId: newItem.id,
              quantity: 1,
              purchasePrice: u.net,
              sellingPrice: pi.sellingPrice ?? null,
              vatRate: rate,
              vatAmount: u.vat,
            },
          });
        }

        const count = await tx.item.count({
          where: { variantId: pi.variantId, status: 'IN_STOCK' },
        });

        const stock = await tx.stockSummary.findUnique({
          where: { variantId: pi.variantId }
        });

        await tx.stockSummary.upsert({
          where: { variantId: pi.variantId },
          update: {
            quantity: count,
            purchasedStock: (stock?.purchasedStock ?? 0) + qty,
            updatedAt: new Date()
          },
          create: {
            variantId: pi.variantId,
            quantity: count,
            purchasedStock: qty
          },
        });
      }

      if (dto.customerOrderId) {
        await tx.customerOrder.update({
          where: { id: dto.customerOrderId },
          data: { status: 'purchased' },
        });
        await tx.customerOrderItem.updateMany({
          where: { customerOrderId: dto.customerOrderId },
          data: { status: 'purchased' },
        });
      }

      return tx.purchase.findUnique({
        where: { id: purchase.id },
        include: this.include,
      });
    }, { timeout: 20000 });
  }

  /* ================= UPDATE ================= */

  async update(id: number, dto: UpdatePurchaseDto) {
    const purchase = await this.findOne(id);

    if (dto.vendorId) {
      const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
      if (!vendor) throw new NotFoundException('Vendor not found');
    }

    const vatApplicable = dto.vatApplicable ?? purchase.vatApplicable;
    const inclusive = dto.pricesIncludeVat ?? purchase.pricesIncludeVat;

    return this.prisma.$transaction(async (tx) => {
      // 1. Update basic fields (totalAmount is server-calculated whenever items are sent)
      const updatedPurchase = await tx.purchase.update({
        where: { id },
        data: {
          ...(dto.vendorId !== undefined && { vendorId: dto.vendorId ?? null }),
          ...(dto.customerId !== undefined && { customerId: dto.customerId ?? null }),
          ...(dto.customerOrderId !== undefined && { customerOrderId: dto.customerOrderId ?? null }),
          ...(dto.purchaseDate !== undefined && { purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : new Date() }),
          ...(dto.invoiceNo !== undefined && { invoiceNo: dto.invoiceNo ?? null }),
          ...(dto.items === undefined && dto.totalAmount !== undefined && { totalAmount: dto.totalAmount, subtotal: dto.totalAmount, vatAmount: 0 }),
          ...(dto.paidAmount !== undefined && { paidAmount: dto.paidAmount }),
          ...(dto.pricesIncludeVat !== undefined && { pricesIncludeVat: dto.pricesIncludeVat }),
          ...(dto.vatApplicable !== undefined && { vatApplicable: dto.vatApplicable }),
          ...(dto.paymentMode !== undefined && { paymentMode: dto.paymentMode }),
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.remarks !== undefined && { remarks: dto.remarks ?? null }),
        },
      });

      // 2. Reconcile items if provided
      if (dto.items) {
        const oldItems = purchase.purchaseItems;
        const oldVariantGroups = new Map<number, typeof oldItems>();
        for (const pi of oldItems) {
          const vId = pi.item.variantId;
          if (!oldVariantGroups.has(vId)) oldVariantGroups.set(vId, []);
          oldVariantGroups.get(vId)!.push(pi);
        }

        const newVariantGroups = new Map<number, PurchaseItemDto>();
        for (const item of dto.items) {
          const vId = item.variantId;
          // If a variant appears multiple times in dto.items, sum the quantity
          if (!newVariantGroups.has(vId)) {
            newVariantGroups.set(vId, { ...item, quantity: item.quantity ?? 1 });
          } else {
            newVariantGroups.get(vId)!.quantity = (newVariantGroups.get(vId)!.quantity ?? 1) + (item.quantity ?? 1);
          }
        }

        // VAT rate per variant (from product)
        const variants = await tx.variant.findMany({
          where: { id: { in: [...newVariantGroups.keys()] } },
          select: { id: true, product: { select: { vatRate: true } } },
        });
        if (variants.length !== newVariantGroups.size) {
          throw new NotFoundException('One or more variants not found');
        }
        const rateByVariant = new Map<number, number>(
          variants.map((v) => [v.id, this.resolveRate(vatApplicable, v.product?.vatRate)]),
        );

        const allVariantIds = new Set([...oldVariantGroups.keys(), ...newVariantGroups.keys()]);

        for (const vId of allVariantIds) {
          const oldPis = oldVariantGroups.get(vId) || [];
          const newReq = newVariantGroups.get(vId);
          const oldQty = oldPis.length;
          const newQty = newReq?.quantity || 0;

          const rate = rateByVariant.get(vId) ?? 0;
          const u = newReq ? this.unitCost(newReq.purchasePrice, rate, inclusive) : null;
          const deletedItemIds = new Set<number>();

          // If quantity decreased, we must delete some items.
          if (newQty < oldQty) {
            const qtyToRemove = oldQty - newQty;
            const unsoldItems = oldPis.filter(pi => pi.item.status === 'IN_STOCK');
            if (unsoldItems.length < qtyToRemove) {
              throw new BadRequestException(`Cannot decrease quantity for variant #${vId}: some items have already been sold.`);
            }
            const itemsToDelete = unsoldItems.slice(0, qtyToRemove);
            for (const pi of itemsToDelete) {
              await tx.item.delete({ where: { id: pi.itemId } });
              deletedItemIds.add(pi.itemId);
            }
          }

          // If quantity increased, we must create new items.
          if (newQty > oldQty && newReq && u) {
            const qtyToAdd = newQty - oldQty;
            for (let i = 0; i < qtyToAdd; i++) {
              const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
              const finalSerialNo = `TRK-${Date.now().toString().slice(-6)}-${randomStr}`;

              const newItem = await tx.item.create({
                data: {
                  serialNo: finalSerialNo,
                  variantId: vId,
                  purchasePrice: u.net,
                  salePrice: newReq.sellingPrice ?? null,
                  vendorId: newReq.vendorId ?? updatedPurchase.vendorId,
                  customerId: updatedPurchase.customerId ?? null,
                  status: 'IN_STOCK',
                },
              });

              await tx.purchaseItem.create({
                data: {
                  purchaseId: purchase.id,
                  itemId: newItem.id,
                  quantity: 1,
                  purchasePrice: u.net,
                  sellingPrice: newReq.sellingPrice ?? null,
                  vatRate: rate,
                  vatAmount: u.vat,
                },
              });
            }
          }

          // Update prices / VAT of the items that remain
          if (newReq && u && newQty > 0 && oldQty > 0) {
            const itemsToKeep = oldPis.filter((pi) => !deletedItemIds.has(pi.itemId));
            const nextSelling = newReq.sellingPrice ?? null;

            for (const pi of itemsToKeep) {
              const oldSelling = pi.sellingPrice != null ? Number(pi.sellingPrice) : null;
              const changed =
                Number(pi.purchasePrice ?? 0) !== u.net ||
                Number(pi.vatAmount) !== u.vat ||
                Number(pi.vatRate) !== rate ||
                oldSelling !== nextSelling;

              if (changed) {
                await tx.purchaseItem.update({
                  where: { id: pi.id },
                  data: {
                    purchasePrice: u.net,
                    sellingPrice: nextSelling,
                    vatRate: rate,
                    vatAmount: u.vat,
                  },
                });
                await tx.item.update({
                  where: { id: pi.itemId },
                  data: {
                    purchasePrice: u.net,
                    salePrice: nextSelling,
                    vendorId: newReq.vendorId ?? updatedPurchase.vendorId,
                  },
                });
              }
            }
          }

          // Finally, recalculate stock for this variant
          const count = await tx.item.count({
            where: { variantId: vId, status: 'IN_STOCK' },
          });
          const soldCount = await tx.item.count({
            where: { variantId: vId, status: 'SOLD' },
          });
          await tx.stockSummary.upsert({
            where: { variantId: vId },
            update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
            create: { variantId: vId, quantity: count, soldStock: soldCount },
          });
        }

        // 3. Re-aggregate purchase totals from its items
        const pis = await tx.purchaseItem.findMany({ where: { purchaseId: id } });
        const subtotal = round2(pis.reduce((s, p) => s + Number(p.purchasePrice ?? 0) * (p.quantity || 1), 0));
        const vatAmount = round2(pis.reduce((s, p) => s + Number(p.vatAmount ?? 0) * (p.quantity || 1), 0));

        await tx.purchase.update({
          where: { id },
          data: { subtotal, vatAmount, totalAmount: round2(subtotal + vatAmount) },
        });
      }

      return tx.purchase.findUnique({
        where: { id: updatedPurchase.id },
        include: this.include,
      });
    }, { timeout: 20000 });
  }

  /* ================= DELETE ================= */

  async remove(id: number) {
    const purchase = await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      // Find all items associated with this purchase
      const itemsToDelete = [];
      for (const pi of purchase.purchaseItems) {
        itemsToDelete.push(pi.item);
      }

      // Delete the purchase (this will cascade delete PurchaseItem records)
      await tx.purchase.delete({ where: { id } });

      // Delete the actual items and update stock summary
      for (const item of itemsToDelete) {
        // Only delete if it hasn't been sold yet
        if (item.status === 'IN_STOCK') {
          await tx.item.delete({ where: { id: item.id } });
        }

        const count = await tx.item.count({
          where: { variantId: item.variantId, status: 'IN_STOCK' },
        });

        const stock = await tx.stockSummary.findUnique({
          where: { variantId: item.variantId }
        });

        await tx.stockSummary.upsert({
          where: { variantId: item.variantId },
          update: {
            quantity: count,
            purchasedStock: Math.max(0, (stock?.purchasedStock ?? 0) - 1),
            updatedAt: new Date()
          },
          create: {
            variantId: item.variantId,
            quantity: count,
            purchasedStock: 0
          },
        });
      }
      return { message: 'Purchase deleted successfully' };
    }, { timeout: 20000 });
  }
}