import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInvoiceCommunicationDto } from './dto/create-invoice-communication.dto';
import { UpdateInvoiceCommunicationDto } from './dto/update-invoice-communication.dto';

@Injectable()
export class InvoiceCommunicationsService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          grandTotal: true,
          status: true,
          customer: {
            select: { id: true, name: true, phone: true, email: true },
          },
        },
      },
    };
  }

  async create(dto: CreateInvoiceCommunicationDto) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: dto.invoiceId },
    });
    if (!invoice) throw new NotFoundException(`Invoice #${dto.invoiceId} not found`);

    return this.prisma.invoiceCommunication.create({
      data: {
        invoiceId:       dto.invoiceId,
        channel:         dto.channel,
        recipient:       dto.recipient       ?? null,
        status:          dto.status          ?? 'PENDING',
        responseMessage: dto.responseMessage ?? null,
        sentAt:          new Date(),
      },
      include: this.include,
    });
  }

  async findAll(invoiceId?: number) {
    return this.prisma.invoiceCommunication.findMany({
      where: invoiceId ? { invoiceId } : undefined,
      include: this.include,
      orderBy: { sentAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const comm = await this.prisma.invoiceCommunication.findUnique({
      where: { id },
      include: this.include,
    });
    if (!comm) throw new NotFoundException(`InvoiceCommunication #${id} not found`);
    return comm;
  }

  async update(id: number, dto: UpdateInvoiceCommunicationDto) {
    await this.findOne(id); // throws 404 if not found
    return this.prisma.invoiceCommunication.update({
      where: { id },
      data: {
        ...(dto.status          !== undefined && { status: dto.status }),
        ...(dto.responseMessage !== undefined && { responseMessage: dto.responseMessage }),
        ...(dto.sentAt          !== undefined && { sentAt: new Date(dto.sentAt) }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.invoiceCommunication.delete({ where: { id } });
  }
}