import {
  Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      sale: {
        include: {
          saleItems: {
            include: { item: { include: { variant: { include: { product: true } } } } },
          },
          payments: true,
        },
      },
      customer: { select: { id: true, name: true, phone: true, email: true, address: true } },
      communications: true,
    };
  }

  async create(dto: CreateInvoiceDto) {
    const sale = await this.prisma.sale.findUnique({ where: { id: dto.saleId } });
    if (!sale) throw new NotFoundException(`Sale #${dto.saleId} not found`);

    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException(`Customer #${dto.customerId} not found`);

    // Use provided invoice number only if it's a non-empty string after trimming;
    // otherwise auto-generate — this guards against the frontend sending ''
    const invoiceNumber =
      dto.invoiceNumber?.trim()
        ? dto.invoiceNumber.trim()
        : await this.generateInvoiceNumber();

    // Totals default to the VAT-calculated figures stored on the sale
    return this.prisma.invoice.create({
      data: {
        saleId:         dto.saleId,
        customerId:     dto.customerId,
        invoiceDate:    sale.saleDate,
        subtotal:       dto.subtotal       ?? sale.subtotal,
        taxAmount:      dto.taxAmount      ?? sale.taxAmount,
        discountAmount: dto.discountAmount ?? sale.discountAmount,
        grandTotal:     dto.grandTotal     ?? sale.grandTotal,
        status:         dto.status         ?? 'DRAFT',
        invoiceNumber,
        notes:          dto.notes          ?? null,
      },
      include: this.include,
    });
  }

  async findAll(status?: string) {
    return this.prisma.invoice.findMany({
      where: {
        ...(status && { status }),
      },
      orderBy: { createdAt: 'desc' },
      include: this.include,
    });
  }

  async findOne(id: number) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: this.include,
    });
    if (!invoice) throw new NotFoundException(`Invoice #${id} not found`);
    return invoice;
  }

  async update(id: number, dto: UpdateInvoiceDto) {
    await this.findOne(id);

    return this.prisma.invoice.update({
      where: { id },
      data: {
        ...(dto.subtotal       !== undefined && { subtotal:       dto.subtotal }),
        ...(dto.taxAmount      !== undefined && { taxAmount:      dto.taxAmount }),
        ...(dto.discountAmount !== undefined && { discountAmount: dto.discountAmount }),
        ...(dto.grandTotal     !== undefined && { grandTotal:     dto.grandTotal }),
        ...(dto.status         !== undefined && { status:         dto.status }),
        // Only update invoiceNumber if it's a non-empty trimmed value
        ...(dto.invoiceNumber?.trim()        && { invoiceNumber:  dto.invoiceNumber.trim() }),
        ...(dto.notes          !== undefined && { notes:          dto.notes }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.invoice.delete({ where: { id } });
  }

  private async generateInvoiceNumber(): Promise<string> {
    const count = await this.prisma.invoice.count();
    const year  = new Date().getFullYear();
    return `INV-${year}-${String(count + 1).padStart(4, '0')}`;
  }
}