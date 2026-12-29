import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerOrderDto } from './dto/create-customer-order.dto';
import { UpdateCustomerOrderDto, UpdateCustomerOrderStatusDto } from './dto/update-customer-order.dto';
import { CustomerOrderStatus } from '@prisma/client';
import { calculateVat, DEFAULT_VAT_RATE } from '../../common/vat.util';

@Injectable()
export class CustomerOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      customer: {
        select: { id: true, name: true, phone: true, email: true, address: true },
      },
      orderItems: {
        include: {
          variant: {
            select: {
              id: true,
              sku: true,
              name: true,
              sellingPrice: true,
              costPrice: true,
              product: { select: { id: true, name: true, vatRate: true } },
            },
          },
        },
      },
      purchases: {
        select: {
          id: true,
          invoiceNo: true,
          status: true,
          purchaseDate: true,
          totalAmount: true,
        },
      },
    };
  }

  /** Quoted VAT totals for an order (per-unit, using each product's VAT rate) */
  private async calcOrderTotals(
    items: { variantId: number; quantity?: number; sellingPrice?: number; targetPrice?: number }[],
    pricesIncludeVat: boolean,
  ) {
    const variantIds = [...new Set(items.map((i) => i.variantId))];
    const variants = await this.prisma.variant.findMany({
      where: { id: { in: variantIds } },
      select: { id: true, product: { select: { vatRate: true } } },
    });
    const rateByVariant = new Map<number, number>(
      variants.map((v) => [v.id, Number(v.product?.vatRate ?? DEFAULT_VAT_RATE)]),
    );

    const units: { base: number; rate: number }[] = [];
    for (const it of items) {
      const price = Number(it.sellingPrice ?? it.targetPrice ?? 0);
      const rate = rateByVariant.get(it.variantId) ?? DEFAULT_VAT_RATE;
      for (let i = 0; i < (it.quantity || 1); i++) units.push({ base: price, rate });
    }

    return calculateVat(units, 0, pricesIncludeVat);
  }

  async create(dto: CreateCustomerOrderDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer) throw new NotFoundException(`Customer #${dto.customerId} not found`);

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('At least one item is required in the customer order');
    }

    for (const item of dto.items) {
      const variant = await this.prisma.variant.findUnique({
        where: { id: item.variantId },
      });
      if (!variant) throw new NotFoundException(`Variant #${item.variantId} not found`);
    }

    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderNo = `ORD-${Date.now().toString().slice(-6)}-${randomSuffix}`;

    const pricesIncludeVat = dto.pricesIncludeVat ?? false;
    const totals = await this.calcOrderTotals(dto.items, pricesIncludeVat);
    const totalAmount = dto.totalAmount ?? totals.grandTotal;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.customerOrder.create({
        data: {
          orderNo,
          customerId: dto.customerId,
          orderDate: dto.orderDate ? new Date(dto.orderDate) : new Date(),
          expectedDate: dto.expectedDate ? new Date(dto.expectedDate) : null,
          priority: dto.priority || 'normal',
          advanceAmount: dto.advanceAmount || 0,
          subtotal: totals.subtotal,
          vatAmount: totals.vat,
          totalAmount,
          pricesIncludeVat,
          remarks: dto.remarks || null,
          status: 'pending',
          orderItems: {
            create: dto.items.map((it) => ({
              variantId: it.variantId,
              quantity: it.quantity || 1,
              targetPrice: it.targetPrice ?? null,
              sellingPrice: it.sellingPrice ?? null,
              notes: it.notes || null,
              status: 'pending',
            })),
          },
        },
        include: this.include,
      });

      return order;
    });
  }

  async findAll(params?: {
    customerId?: number;
    status?: CustomerOrderStatus;
    priority?: string;
    search?: string;
  }) {
    const { customerId, status, priority, search } = params || {};

    const where: any = {};
    if (customerId) where.customerId = customerId;
    if (status) where.status = status;
    if (priority) where.priority = priority;

    if (search) {
      where.OR = [
        { orderNo: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
        { customer: { phone: { contains: search, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.customerOrder.findMany({
      where,
      include: this.include,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPendingDemands(customerId?: number) {
    const whereCondition: any = {
      status: 'pending',
    };
    if (customerId) {
      whereCondition.customerId = customerId;
    }

    const pendingOrders = await this.prisma.customerOrder.findMany({
      where: whereCondition,
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        orderItems: {
          where: { status: 'pending' },
          include: {
            variant: {
              select: {
                id: true,
                sku: true,
                name: true,
                costPrice: true,
                sellingPrice: true,
                product: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    });

    const suggestions: Array<{
      orderItemId: number;
      customerOrderId: number;
      orderNo: string;
      customerId: number;
      customerName: string;
      customerPhone: string | null;
      variantId: number;
      sku: string;
      variantName: string | null;
      productName: string;
      quantity: number;
      targetPrice: number | null;
      sellingPrice: number | null;
      priority: string;
      orderDate: Date;
      expectedDate: Date | null;
      notes: string | null;
    }> = [];

    for (const order of pendingOrders) {
      for (const item of order.orderItems) {
        suggestions.push({
          orderItemId: item.id,
          customerOrderId: order.id,
          orderNo: order.orderNo,
          customerId: order.customer.id,
          customerName: order.customer.name,
          customerPhone: order.customer.phone,
          variantId: item.variantId,
          sku: item.variant.sku,
          variantName: item.variant.name,
          productName: item.variant.product.name,
          quantity: item.quantity,
          targetPrice: item.targetPrice ? Number(item.targetPrice) : item.variant.costPrice ? Number(item.variant.costPrice) : null,
          sellingPrice: item.sellingPrice ? Number(item.sellingPrice) : item.variant.sellingPrice ? Number(item.variant.sellingPrice) : null,
          priority: order.priority,
          orderDate: order.orderDate,
          expectedDate: order.expectedDate,
          notes: item.notes || order.remarks,
        });
      }
    }

    return suggestions;
  }

  async findOne(id: number) {
    const order = await this.prisma.customerOrder.findUnique({
      where: { id },
      include: this.include,
    });
    if (!order) throw new NotFoundException(`Customer order #${id} not found`);
    return order;
  }

  async update(id: number, dto: UpdateCustomerOrderDto) {
    const existing = await this.findOne(id);

    const pricesIncludeVat = dto.pricesIncludeVat ?? existing.pricesIncludeVat;
    const hasNewItems = !!dto.items && dto.items.length > 0;
    const totals = hasNewItems ? await this.calcOrderTotals(dto.items!, pricesIncludeVat) : null;

    return this.prisma.$transaction(async (tx) => {
      if (hasNewItems) {
        await tx.customerOrderItem.deleteMany({
          where: { customerOrderId: id },
        });

        for (const item of dto.items!) {
          const variant = await tx.variant.findUnique({ where: { id: item.variantId } });
          if (!variant) throw new NotFoundException(`Variant #${item.variantId} not found`);

          await tx.customerOrderItem.create({
            data: {
              customerOrderId: id,
              variantId: item.variantId,
              quantity: item.quantity || 1,
              targetPrice: item.targetPrice ?? null,
              sellingPrice: item.sellingPrice ?? null,
              notes: item.notes || null,
              status: dto.status || 'pending',
            },
          });
        }
      }

      return tx.customerOrder.update({
        where: { id },
        data: {
          ...(dto.customerId && { customerId: dto.customerId }),
          ...(dto.orderDate && { orderDate: new Date(dto.orderDate) }),
          ...(dto.expectedDate !== undefined && { expectedDate: dto.expectedDate ? new Date(dto.expectedDate) : null }),
          ...(dto.priority && { priority: dto.priority }),
          ...(dto.advanceAmount !== undefined && { advanceAmount: dto.advanceAmount }),
          ...(dto.pricesIncludeVat !== undefined && { pricesIncludeVat: dto.pricesIncludeVat }),
          ...(totals && {
            subtotal: totals.subtotal,
            vatAmount: totals.vat,
            totalAmount: dto.totalAmount ?? totals.grandTotal,
          }),
          ...(!totals && dto.totalAmount !== undefined && { totalAmount: dto.totalAmount }),
          ...(dto.remarks !== undefined && { remarks: dto.remarks ?? null }),
          ...(dto.status && { status: dto.status }),
        },
        include: this.include,
      });
    });
  }

  async updateStatus(id: number, dto: UpdateCustomerOrderStatusDto) {
    await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      await tx.customerOrderItem.updateMany({
        where: { customerOrderId: id },
        data: { status: dto.status },
      });

      return tx.customerOrder.update({
        where: { id },
        data: { status: dto.status },
        include: this.include,
      });
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.customerOrder.delete({
      where: { id },
    });
  }
}