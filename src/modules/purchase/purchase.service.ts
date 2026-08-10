import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';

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