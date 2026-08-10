import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto';

@Injectable()
export class ExpenseCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateExpenseCategoryDto) {
    const existing = await this.prisma.expenseCategory.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
    });
    if (existing) throw new ConflictException('Expense category with this name already exists');

    return this.prisma.expenseCategory.create({
      data: {
        name:        dto.name.trim(),
        description: dto.description ?? null,
        status:      dto.status ?? 'active',
      },
    });
  }

  async findAll(showAll = true) {
    return this.prisma.expenseCategory.findMany({
      where: showAll ? undefined : { status: 'active' },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const cat = await this.prisma.expenseCategory.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException(`ExpenseCategory #${id} not found`);
    return cat;
  }

  async update(id: number, dto: UpdateExpenseCategoryDto) {
    await this.findOne(id);

    if (dto.name) {
      const dup = await this.prisma.expenseCategory.findFirst({
        where: { name: { equals: dto.name, mode: 'insensitive' }, NOT: { id } },
      });
      if (dup) throw new ConflictException('Another category with this name already exists');
    }

    return this.prisma.expenseCategory.update({
      where: { id },
      data: {
        ...(dto.name        !== undefined && { name:        dto.name.trim() }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.status      !== undefined && { status:      dto.status }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.expenseCategory.delete({ where: { id } });
  }
}