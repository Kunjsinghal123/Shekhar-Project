import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateStateDto } from './dto/create-state.dto';
import { UpdateStateDto } from './dto/update-state.dto';

@Injectable()
export class StatesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.state.findMany({
      include: { _count: { select: { cities: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const state = await this.prisma.state.findUnique({
      where: { id },
      include: { cities: true, _count: { select: { cities: true } } },
    });
    if (!state) throw new NotFoundException(`State #${id} not found`);
    return state;
  }

  async create(dto: CreateStateDto) {
    return this.prisma.state.create({
      data: { name: dto.name, code: dto.code ?? null, status: dto.status ?? 'active' },
    });
  }

  async update(id: number, dto: UpdateStateDto) {
    await this.findOne(id);
    return this.prisma.state.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.code !== undefined && { code: dto.code }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });
  }

  async toggleStatus(id: number) {
    const state = await this.findOne(id);
    return this.prisma.state.update({ where: { id }, data: { status: state.status === 'active' ? 'inactive' : 'active' } });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.state.delete({ where: { id } });
  }
}