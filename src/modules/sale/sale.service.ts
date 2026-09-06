import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSaleDto, SaleStatus, InvoiceStatus } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';

import { AuditLogService } from '../audit-log/audit-log.service';

@Injectable()
export class SaleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private get include() {
    return {
      customer: { select: { id: true, name: true, phone: true, email: true } },
      location: { select: { id: true, name: true } },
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

  /* ================= CREATE ================= */

  async create(dto: CreateSaleDto) {
    /* Validate customer (optional for walk-in) */
    if (dto.customerId) {
      const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException(`Customer #${dto.customerId} not found`);
    }

    /* Validate location */
    if (dto.locationId) {
      const loc = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!loc) throw new NotFoundException(`Location #${dto.locationId} not found`);
    }

    /* Derive financials */
    const subtotal       = dto.subtotal       ?? 0;
    const taxAmount      = dto.taxAmount      ?? 0;
    const discountAmount = dto.discountAmount  ?? 0;
    const grandTotal     = dto.grandTotal;
    const paidAmount     = dto.paidAmount     ?? 0;

    return this.prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({
        data: {
          customerId:     dto.customerId     ?? null,
          locationId:     dto.locationId,
          adminId:        dto.adminId        ?? null,
          saleDate:       dto.saleDate       ? new Date(dto.saleDate) : new Date(),
          subtotal,
          taxAmount,
          discountAmount,
          grandTotal,
          paidAmount,
          paymentMode:    dto.paymentMode    ?? 'cash',
          status:         dto.status         ?? SaleStatus.COMPLETED,
          invoiceStatus:  dto.invoiceStatus  ?? InvoiceStatus.PENDING,
          remarks:        dto.remarks        ?? null,
        },
      });

      if (dto.items && dto.items.length > 0) {
        for (const itemReq of dto.items) {
          const whereCondition: any = {
            variantId: itemReq.variantId,
            locationId: dto.locationId,
            status: 'IN_STOCK',
          };
          if (itemReq.vendorId) {
            whereCondition.vendorId = Number(itemReq.vendorId);
          }

          const availableItems = await tx.item.findMany({
            where: whereCondition,
            take: itemReq.quantity,
          });

          if (availableItems.length < itemReq.quantity) {
            throw new BadRequestException(`Quantity is not available in stock for variant #${itemReq.variantId}`);
          }

          for (const item of availableItems) {
            // Update item to SOLD
            await tx.item.update({
              where: { id: item.id },
              data: { status: 'SOLD', soldAt: new Date() },
            });

            // Create SaleItem
            await tx.saleItem.create({
              data: {
                saleId: sale.id,
                itemId: item.id,
                salePrice: itemReq.salePrice,
                price: itemReq.salePrice,
              },
            });
          }

          // Recalculate stock
          const count = await tx.item.count({
            where: { variantId: itemReq.variantId, locationId: dto.locationId, status: 'IN_STOCK' },
          });
          const soldCount = await tx.item.count({
            where: { variantId: itemReq.variantId, locationId: dto.locationId, status: 'SOLD' },
          });

          await tx.stockSummary.upsert({
            where: { variantId_locationId: { variantId: itemReq.variantId, locationId: dto.locationId } },
            update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
            create: { variantId: itemReq.variantId, locationId: dto.locationId, quantity: count, soldStock: soldCount },
          });
        }
      }

      const result = await tx.sale.findUnique({
        where: { id: sale.id },
        include: this.include,
      });

      await this.auditLog.log({
        adminId: dto.adminId,
        action: 'CREATE',
        entity: 'Sale',
        entityId: sale.id,
        description: `Created Sale #${sale.id} (Grand Total: £${grandTotal})`,
        details: { customerId: dto.customerId, grandTotal, itemsCount: dto.items?.length || 0 },
      });

      return result;
    });
  }

  /* ================= READ ALL ================= */

  async findAll(filters?: {
    customerId?:    number;
    locationId?:    number;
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
        ...(filters?.locationId    && { locationId:    filters.locationId }),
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

    if (dto.locationId) {
      const loc = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!loc) throw new NotFoundException(`Location #${dto.locationId} not found`);
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Update basic fields
      const updatedSale = await tx.sale.update({
        where: { id },
        data: {
          ...(dto.customerId !== undefined && { customerId: dto.customerId ?? null }),
          ...(dto.locationId !== undefined && { locationId: dto.locationId }),
          ...(dto.saleDate !== undefined && { saleDate: new Date(dto.saleDate) }),
          ...(dto.subtotal !== undefined && { subtotal: dto.subtotal }),
          ...(dto.taxAmount !== undefined && { taxAmount: dto.taxAmount }),
          ...(dto.discountAmount !== undefined && { discountAmount: dto.discountAmount }),
          ...(dto.grandTotal !== undefined && { grandTotal: dto.grandTotal }),
          ...(dto.paidAmount !== undefined && { paidAmount: dto.paidAmount }),
          ...(dto.paymentMode !== undefined && { paymentMode: dto.paymentMode }),
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.invoiceStatus !== undefined && { invoiceStatus: dto.invoiceStatus }),
          ...(dto.remarks !== undefined && { remarks: dto.remarks }),
        },
      });

      // 2. Reconcile Items
      if (dto.items) {
        // Find existing sale items and revert them
        const existingSaleItems = sale.saleItems;
        const variantsToRecalculate = new Set<number>();
        
        for (const saleItem of existingSaleItems) {
          variantsToRecalculate.add(saleItem.item.variantId);
          // Revert Item back to IN_STOCK
          await tx.item.update({
            where: { id: saleItem.itemId },
            data: { status: 'IN_STOCK', soldAt: null },
          });
          // Delete SaleItem
          await tx.saleItem.delete({ where: { id: saleItem.id } });
        }

        // Apply new items
        const locId = dto.locationId ?? sale.locationId;
        if (locId) {
          for (const itemReq of dto.items) {
            variantsToRecalculate.add(itemReq.variantId);
            
            const availableItems = await tx.item.findMany({
              where: { variantId: itemReq.variantId, locationId: locId, status: 'IN_STOCK' },
              take: itemReq.quantity,
            });

            if (availableItems.length < itemReq.quantity) {
              throw new BadRequestException(`Quantity is not available in stock for variant #${itemReq.variantId}`);
            }

            for (const item of availableItems) {
              // Update item to SOLD
              await tx.item.update({
                where: { id: item.id },
                data: { status: 'SOLD', soldAt: new Date() },
              });

              // Create SaleItem
              await tx.saleItem.create({
                data: {
                  saleId: sale.id,
                  itemId: item.id,
                  salePrice: itemReq.salePrice,
                  price: itemReq.salePrice,
                },
              });
            }
          }

          // Recalculate stock for all involved variants
          for (const vId of variantsToRecalculate) {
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
          
          if (dto.locationId !== undefined && sale.locationId && sale.locationId !== locId) {
            for (const vId of variantsToRecalculate) {
              const count = await tx.item.count({
                where: { variantId: vId, locationId: sale.locationId, status: 'IN_STOCK' },
              });
              const soldCount = await tx.item.count({
                where: { variantId: vId, locationId: sale.locationId, status: 'SOLD' },
              });
              await tx.stockSummary.upsert({
                where: { variantId_locationId: { variantId: vId, locationId: sale.locationId } },
                update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
                create: { variantId: vId, locationId: sale.locationId, quantity: count, soldStock: soldCount },
              });
            }
          }
        }
      }

      return tx.sale.findUnique({
        where: { id: updatedSale.id },
        include: this.include,
      });
    });
  }

  /* ================= DELETE ================= */

  async remove(id: number) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: { saleItems: { include: { item: true } } },
    });
    if (!sale) throw new NotFoundException(`Sale #${id} not found`);

    await this.prisma.$transaction(async (tx) => {
      // Revert items back to IN_STOCK
      for (const saleItem of sale.saleItems) {
        await tx.item.update({
          where: { id: saleItem.itemId },
          data: { status: 'IN_STOCK', soldAt: null },
        });

        // Recalculate stock for that variant and location
        if (saleItem.item.variantId && saleItem.item.locationId) {
          const count = await tx.item.count({
            where: { variantId: saleItem.item.variantId, locationId: saleItem.item.locationId, status: 'IN_STOCK' },
          });
          const soldCount = await tx.item.count({
            where: { variantId: saleItem.item.variantId, locationId: saleItem.item.locationId, status: 'SOLD' },
          });

          await tx.stockSummary.upsert({
            where: { variantId_locationId: { variantId: saleItem.item.variantId, locationId: saleItem.item.locationId } },
            update: { quantity: count, soldStock: soldCount, updatedAt: new Date() },
            create: { variantId: saleItem.item.variantId, locationId: saleItem.item.locationId, quantity: count, soldStock: soldCount },
          });
        }
      }

      await tx.sale.delete({ where: { id } });
    });

    return { message: 'Sale deleted successfully' };
  }

  /* ================= SUMMARY ================= */

  async summary(locationId?: number, fromDate?: string, toDate?: string) {
    const sales = await this.findAll({ locationId, fromDate, toDate });
    const totalRevenue = sales.reduce((s, x) => s + Number(x.grandTotal ?? 0), 0);
    const totalPaid    = sales.reduce((s, x) => s + Number(x.paidAmount  ?? 0), 0);
    const totalDue     = totalRevenue - totalPaid;
    return {
      totalSales: sales.length,
      totalRevenue,
      totalPaid,
      totalDue,
    };
  }
}