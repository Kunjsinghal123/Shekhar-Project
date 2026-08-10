import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCityDto } from './dto/create-city.dto';
import { UpdateCityDto } from './dto/update-city.dto';

@Injectable()
export class CitiesService {
  constructor(private prisma: PrismaService) {}

  private get include() {
    return {
      state: { select: { id: true, name: true, code: true } },
      _count: { select: { locations: true } },
    };
  }

  async findAll(stateId?: number) {
    return this.prisma.city.findMany({
      where: stateId ? { stateId } : undefined,
      include: this.include,
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const city = await this.prisma.city.findUnique({ where: { id }, include: this.include });
    if (!city) throw new NotFoundException(`City #${id} not found`);
    return city;
  }

  async create(dto: CreateCityDto) {
    const state = await this.prisma.state.findUnique({ where: { id: dto.stateId } });
    if (!state) throw new BadRequestException(`State #${dto.stateId} not found`);
    return this.prisma.city.create({
      data: { name: dto.name, code: dto.code ?? null, stateId: dto.stateId, status: dto.status ?? 'active' },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateCityDto) {
    await this.findOne(id);
    if (dto.stateId) {
      const state = await this.prisma.state.findUnique({ where: { id: dto.stateId } });
      if (!state) throw new BadRequestException(`State #${dto.stateId} not found`);
    }
    return this.prisma.city.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.code !== undefined && { code: dto.code }),
        ...(dto.stateId !== undefined && { stateId: dto.stateId }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
      include: this.include,
    });
  }

  async toggleStatus(id: number) {
    const c = await this.findOne(id);
    return this.prisma.city.update({ where: { id }, data: { status: c.status === 'active' ? 'inactive' : 'active' }, include: this.include });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.city.delete({ where: { id } });
  }
}