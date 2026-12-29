import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { UpdateCustomerNoteDto } from './dto/update-customer-note.dto';

@Injectable()
export class CustomerNotesService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      customer: { select: { id: true, name: true, phone: true } },
      admin:    { select: { id: true, name: true, email: true } },
    };
  }

  async create(dto: CreateCustomerNoteDto) {
    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException(`Customer #${dto.customerId} not found`);

    return this.prisma.customerNote.create({
      data: {
        customerId: dto.customerId,
        note:       dto.note,
        adminId:    dto.adminId ?? null,
      },
      include: this.include,
    });
  }

  async findAll(customerId?: number) {
    return this.prisma.customerNote.findMany({
      where: customerId ? { customerId } : undefined,
      include: this.include,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const note = await this.prisma.customerNote.findUnique({
      where: { id },
      include: this.include,
    });
    if (!note) throw new NotFoundException(`CustomerNote #${id} not found`);
    return note;
  }

  async update(id: number, dto: UpdateCustomerNoteDto) {
    await this.findOne(id);
    return this.prisma.customerNote.update({
      where: { id },
      data:  { ...(dto.note !== undefined && { note: dto.note }) },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.customerNote.delete({ where: { id } });
  }
}