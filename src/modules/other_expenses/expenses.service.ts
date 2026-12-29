import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      category: { select: { id: true, name: true } },
      admin:    { select: { id: true, name: true, email: true } },
    };
  }

  async create(dto: CreateExpenseDto) {
    const cat = await this.prisma.expenseCategory.findUnique({ where: { id: dto.categoryId } });
    if (!cat) throw new NotFoundException(`ExpenseCategory #${dto.categoryId} not found`);

    return this.prisma.otherExpense.create({
      data: {
        categoryId:  dto.categoryId,
        adminId:     dto.adminId     ?? null,
        amount:      dto.amount,
        description: dto.description ?? null,
        date:        dto.date ? new Date(dto.date) : new Date(),
      },
      include: this.include,
    });
  }

  async findAll(categoryId?: number, fromDate?: string, toDate?: string) {
    return this.prisma.otherExpense.findMany({
      where: {
        ...(categoryId && { categoryId }),
        ...(fromDate || toDate
          ? {
              date: {
                ...(fromDate && { gte: new Date(fromDate) }),
                ...(toDate   && { lte: new Date(toDate) }),
              },
            }
          : {}),
      },
      include: this.include,
      orderBy: { date: 'desc' },
    });
  }

  async findOne(id: number) {
    const expense = await this.prisma.otherExpense.findUnique({
      where: { id },
      include: this.include,
    });
    if (!expense) throw new NotFoundException(`Expense #${id} not found`);
    return expense;
  }

  async update(id: number, dto: UpdateExpenseDto) {
    await this.findOne(id);

    if (dto.categoryId) {
      const cat = await this.prisma.expenseCategory.findUnique({ where: { id: dto.categoryId } });
      if (!cat) throw new NotFoundException(`ExpenseCategory #${dto.categoryId} not found`);
    }

    return this.prisma.otherExpense.update({
      where: { id },
      data: {
        ...(dto.categoryId  !== undefined && { categoryId:  dto.categoryId }),
        ...(dto.amount      !== undefined && { amount:      dto.amount }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.date        !== undefined && { date:        new Date(dto.date) }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.otherExpense.delete({ where: { id } });
  }

  async summary(fromDate?: string, toDate?: string) {
    const expenses = await this.findAll(undefined, fromDate, toDate);
    const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
    return { total, count: expenses.length, expenses };
  }
}