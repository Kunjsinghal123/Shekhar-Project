import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { UpdatePurchaseDto } from './dto/update-purchase.dto';

@Injectable()
export class PurchaseService {
  constructor(private readonly prisma: PrismaService) { }

  private get include() {
    return {
      vendor: { select: { id: true, name: true } },
      customer: { select: { id: true, name: true } },
      location: { select: { id: true, name: true } },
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

  async findAll(params?: { vendorId?: number; locationId?: number; status?: string; variantId?: number; limit?: number; fromDate?: string; toDate?: string }) {
    return this.prisma.purchase.findMany({
      where: {
        ...(params?.vendorId && { vendorId: params.vendorId }),
        ...(params?.locationId && { locationId: params.locationId }),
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

  async create(dto: CreatePurchaseDto) {
    const items = dto.items ?? [];

    if (dto.vendorId) {
      const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
      if (!vendor) throw new NotFoundException('Vendor not found');
    }

    if (dto.locationId) {
      const location = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!location) throw new NotFoundException('Location not found');
    }

    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException('Customer not found');
    }

    for (const pi of items) {
      const variant = await this.prisma.variant.findUnique({ where: { id: pi.variantId } });
      if (!variant) throw new NotFoundException(`Variant #${pi.variantId} not found`);
    }

    const totalAmount = dto.totalAmount ?? items.reduce((sum, i) => sum + (i.purchasePrice * (i.quantity ?? 1)), 0);

    return this.prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.create({
        data: {
          vendorId: dto.vendorId ?? null,
          customerId: dto.customerId ?? null,
          locationId: dto.locationId ?? null,
          purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : new Date(),
          invoiceNo: dto.invoiceNo ?? null,
          totalAmount,
          paidAmount: dto.paidAmount ?? 0,
          paymentMode: dto.paymentMode ?? 'cash',
          status: dto.status ?? 'pending',
          remarks: dto.remarks ?? null,
        },
      });

      if (items && items.length > 0) {
        for (const pi of items) {
          const qty = pi.quantity ?? 1;
          for (let i = 0; i < qty; i++) {
            // Auto-generate a Tracking No.
            const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
            const finalSerialNo = `TRK-${Date.now().toString().slice(-6)}-${randomStr}`;

            const newItem = await tx.item.create({
              data: {
                serialNo: finalSerialNo,
                variantId: pi.variantId,
                locationId: dto.locationId ?? null,
                purchasePrice: pi.purchasePrice,
                salePrice: pi.sellingPrice ?? null,
                vendorId: pi.vendorId ?? dto.vendorId ?? null,
                status: 'IN_STOCK',
              },
            });

            await tx.purchaseItem.create({
              data: {
                purchaseId: purchase.id,
                itemId: newItem.id,
                quantity: 1,
                purchasePrice: pi.purchasePrice,
                sellingPrice: pi.sellingPrice ?? null,
              },
            });
          }

          if (dto.locationId) {
            const count = await tx.item.count({
              where: { variantId: pi.variantId, locationId: dto.locationId, status: 'IN_STOCK' },
            });

            const stock = await tx.stockSummary.findUnique({
              where: { variantId_locationId: { variantId: pi.variantId, locationId: dto.locationId } }
            });

            await tx.stockSummary.upsert({
              where: { variantId_locationId: { variantId: pi.variantId, locationId: dto.locationId } },
              update: {
                quantity: count,
                purchasedStock: (stock?.purchasedStock ?? 0) + qty,
                updatedAt: new Date()
              },
              create: {
                variantId: pi.variantId,
                locationId: dto.locationId,
                quantity: count,
                purchasedStock: qty
              },
            });
          }
        }
      }

      return tx.purchase.findUnique({
        where: { id: purchase.id },
        include: this.include,
      });
    });
  }

  async update(id: number, dto: UpdatePurchaseDto) {
    const purchase = await this.findOne(id);

    if (dto.vendorId) {
      const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
      if (!vendor) throw new NotFoundException('Vendor not found');
    }

    if (dto.locationId) {
      const location = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!location) throw new NotFoundException('Location not found');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Update basic fields
      const updatedPurchase = await tx.purchase.update({
        where: { id },
        data: {
          ...(dto.vendorId !== undefined && { vendorId: dto.vendorId ?? null }),
          ...(dto.customerId !== undefined && { customerId: dto.customerId ?? null }),
          ...(dto.locationId !== undefined && { locationId: dto.locationId ?? null }),
          ...(dto.purchaseDate !== undefined && { purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : new Date() }),
          ...(dto.invoiceNo !== undefined && { invoiceNo: dto.invoiceNo ?? null }),
          ...(dto.totalAmount !== undefined && { totalAmount: dto.totalAmount }),
          ...(dto.paidAmount !== undefined && { paidAmount: dto.paidAmount }),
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

        const newVariantGroups = new Map<number, (typeof dto.items)[0]>();
        for (const item of dto.items) {
          const vId = item.variantId;
          // If a variant appears multiple times in dto.items, sum the quantity
          if (!newVariantGroups.has(vId)) {
            newVariantGroups.set(vId, { ...item, quantity: item.quantity ?? 1 });
          } else {
            newVariantGroups.get(vId)!.quantity = (newVariantGroups.get(vId)!.quantity ?? 1) + (item.quantity ?? 1);
          }
        }

        const allVariantIds = new Set([...oldVariantGroups.keys(), ...newVariantGroups.keys()]);
        const locId = dto.locationId ?? purchase.locationId;

        for (const vId of allVariantIds) {
          const oldPis = oldVariantGroups.get(vId) || [];
          const newReq = newVariantGroups.get(vId);
          const oldQty = oldPis.length;
          const newQty = newReq?.quantity || 0;

          // If quantity decreased, we must delete some items.
          if (newQty < oldQty) {
            const qtyToRemove = oldQty - newQty;
            const unsoldItems = oldPis.filter(pi => pi.item.status === 'IN_STOCK');
            if (unsoldItems.length < qtyToRemove) {
              throw new BadRequestException(`Cannot decrease quantity for variant #${vId}: some items have already been sold.`);
            }
            // Delete the exact number of unsold items
            const itemsToDelete = unsoldItems.slice(0, qtyToRemove);
            for (const pi of itemsToDelete) {
              await tx.item.delete({ where: { id: pi.itemId } });
            }
          }

          // If quantity increased, we must create new items.
          if (newQty > oldQty) {
            const qtyToAdd = newQty - oldQty;
            for (let i = 0; i < qtyToAdd; i++) {
              const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
              const finalSerialNo = `TRK-${Date.now().toString().slice(-6)}-${randomStr}`;

              const newItem = await tx.item.create({
                data: {
                  serialNo: finalSerialNo,
                  variantId: vId,
                  locationId: locId,
                  purchasePrice: newReq!.purchasePrice,
                  salePrice: newReq!.sellingPrice ?? null,
                  vendorId: newReq!.vendorId ?? updatedPurchase.vendorId,
                  status: 'IN_STOCK',
                },
              });

              await tx.purchaseItem.create({
                data: {
                  purchaseId: purchase.id,
                  itemId: newItem.id,
                  quantity: 1,
                  purchasePrice: newReq!.purchasePrice,
                  sellingPrice: newReq!.sellingPrice ?? null,
                },
              });
            }
          }

          // If prices changed, we should update the prices of the remaining old items
          if (newReq && (newQty > 0) && oldQty > 0) {
            const itemsToKeep = oldPis.slice(0, Math.min(oldQty, newQty));
            for (const pi of itemsToKeep) {
              const oldPurchasePrice = pi.purchasePrice ? Number(pi.purchasePrice) : undefined;
              const oldSellingPrice = pi.sellingPrice ? Number(pi.sellingPrice) : undefined;
              if (oldPurchasePrice !== newReq.purchasePrice || oldSellingPrice !== newReq.sellingPrice) {
                await tx.purchaseItem.update({
                  where: { id: pi.id },
                  data: {
                    purchasePrice: newReq.purchasePrice,
                    sellingPrice: newReq.sellingPrice ?? null,
                  },
                });
                await tx.item.update({
                  where: { id: pi.itemId },
                  data: {
                    purchasePrice: newReq.purchasePrice,
                    salePrice: newReq.sellingPrice ?? null,
                    vendorId: newReq.vendorId ?? updatedPurchase.vendorId,
                    locationId: locId,
                  },
                });
              } else if (dto.locationId !== undefined && pi.item.locationId !== dto.locationId) {
                // Just update location if changed
                await tx.item.update({
                  where: { id: pi.itemId },
                  data: { locationId: locId },
                });
              }
            }
          }

          // Finally, recalculate stock for this variant at this location (and old location if it changed)
          if (locId) {
            const count = await tx.item.count({
              where: { variantId: vId, locationId: locId, status: 'IN_STOCK' },
            });
            const soldCount = await tx.item.count({
              where: { variantId: vId, locationId: locId, status: 'SOLD' },
            });
            await tx.stockSummary.upsert({
              where: { variantId_locationId: { variantId: vId, locationId: locId } },
              update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
              create: { variantId: vId, locationId: locId, quantity: count, soldStock: soldCount },
            });
          }
          if (dto.locationId !== undefined && purchase.locationId && purchase.locationId !== locId) {
            // Also update old location stock
            const count = await tx.item.count({
              where: { variantId: vId, locationId: purchase.locationId, status: 'IN_STOCK' },
            });
            const soldCount = await tx.item.count({
              where: { variantId: vId, locationId: purchase.locationId, status: 'SOLD' },
            });
            await tx.stockSummary.upsert({
              where: { variantId_locationId: { variantId: vId, locationId: purchase.locationId } },
              update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
              create: { variantId: vId, locationId: purchase.locationId, quantity: count, soldStock: soldCount },
            });
          }
        }
      }

      return tx.purchase.findUnique({
        where: { id: updatedPurchase.id },
        include: this.include,
      });
    });
  }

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

        if (item.locationId) {
          const count = await tx.item.count({
            where: { variantId: item.variantId, locationId: item.locationId, status: 'IN_STOCK' },
          });

          const stock = await tx.stockSummary.findUnique({
            where: { variantId_locationId: { variantId: item.variantId, locationId: item.locationId } }
          });

          await tx.stockSummary.upsert({
            where: { variantId_locationId: { variantId: item.variantId, locationId: item.locationId } },
            update: {
              quantity: count,
              purchasedStock: Math.max(0, (stock?.purchasedStock ?? 0) - 1),
              updatedAt: new Date()
            },
            create: {
              variantId: item.variantId,
              locationId: item.locationId,
              quantity: count,
              purchasedStock: 0
            },
          });
        }
      }
      return { message: 'Purchase deleted successfully' };
    });
  }
}