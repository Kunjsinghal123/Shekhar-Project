import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  private get include() {
    return {
      state: { select: { id: true, name: true, code: true } },
      city:  { select: { id: true, name: true, code: true } },
    };
  }

  async findAll() {
    return this.prisma.location.findMany({
      include: this.include,
      orderBy: { id: 'desc' },
    });
  }

  async findOne(id: number) {
    const loc = await this.prisma.location.findUnique({
      where: { id },
      include: this.include,
    });
    if (!loc) throw new NotFoundException(`Location #${id} not found`);
    return loc;
  }

  private async validateStateCity(stateId?: number, cityId?: number) {
    if (stateId) {
      const state = await this.prisma.state.findUnique({ where: { id: stateId } });
      if (!state) throw new BadRequestException(`State #${stateId} not found`);
    }
    if (cityId) {
      const city = await this.prisma.city.findUnique({ where: { id: cityId } });
      if (!city) throw new NotFoundException(`City #${cityId} not found`);
      if (stateId && city.stateId !== stateId)
        throw new BadRequestException('City does not belong to the selected state');
    }
  }

  async create(dto: CreateLocationDto) {
    await this.validateStateCity(dto.stateId, dto.cityId);
    return this.prisma.location.create({
      data: {
        name:    dto.name,
        type:    dto.type    ?? 'SHOP',
        address: dto.address ?? null,
        status:  dto.status  ?? 'active',
        stateId: dto.stateId ?? null,
        cityId:  dto.cityId  ?? null,
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateLocationDto) {
    await this.findOne(id);
    await this.validateStateCity(dto.stateId, dto.cityId);
    return this.prisma.location.update({
      where: { id },
      data: {
        ...(dto.name    !== undefined && { name:    dto.name }),
        ...(dto.type    !== undefined && { type:    dto.type }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.status  !== undefined && { status:  dto.status }),
        ...(dto.stateId !== undefined && { stateId: dto.stateId ?? null }),
        ...(dto.cityId  !== undefined && { cityId:  dto.cityId  ?? null }),
      },
      include: this.include,
    });
  }

  async toggleStatus(id: number) {
    const loc = await this.findOne(id);
    return this.prisma.location.update({
      where: { id },
      data:  { status: loc.status === 'active' ? 'inactive' : 'active' },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.location.delete({ where: { id } });
  }
}