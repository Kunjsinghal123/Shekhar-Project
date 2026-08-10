import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';

@Injectable()
export class VendorService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      location: { select: { id: true, name: true } },
      _count:   { select: { purchases: true } },
    };
  }

  async findAll(search?: string) {
    return this.prisma.vendor.findMany({
      where: search
        ? {
            OR: [
              { name:  { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      include: this.include,
    });
  }

  async findOne(id: number) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: this.include,
    });
    if (!vendor) throw new NotFoundException(`Vendor #${id} not found`);
    return vendor;
  }

  async create(dto: CreateVendorDto) {
    if (dto.locationId) {
      const loc = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!loc) throw new NotFoundException(`Location #${dto.locationId} not found`);
    }

    return this.prisma.vendor.create({
      data: {
        name:       dto.name,
        phone:      dto.phone      ?? null,
        email:      dto.email      ?? null,
        address:    dto.address    ?? null,
        type:       dto.type       ?? 'BULK',
        gstNo:      dto.gstNo      ?? null,
        locationId: dto.locationId ?? null,
        status:     dto.status     ?? 'active',
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateVendorDto) {
    await this.findOne(id);

    if (dto.locationId) {
      const loc = await this.prisma.location.findUnique({ where: { id: dto.locationId } });
      if (!loc) throw new NotFoundException(`Location #${dto.locationId} not found`);
    }

    return this.prisma.vendor.update({
      where: { id },
      data: {
        ...(dto.name       !== undefined && { name:       dto.name }),
        ...(dto.phone      !== undefined && { phone:      dto.phone }),
        ...(dto.email      !== undefined && { email:      dto.email }),
        ...(dto.address    !== undefined && { address:    dto.address }),
        ...(dto.type       !== undefined && { type:       dto.type }),
        ...(dto.gstNo      !== undefined && { gstNo:      dto.gstNo }),
        ...(dto.locationId !== undefined && { locationId: dto.locationId ?? null }),
        ...(dto.status     !== undefined && { status:     dto.status }),
      },
      include: this.include,
    });
  }

  async toggleStatus(id: number) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) throw new NotFoundException(`Vendor #${id} not found`);

    const newStatus = vendor.status === 'active' ? 'inactive' : 'active';
    return this.prisma.vendor.update({
      where: { id },
      data:  { status: newStatus },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.vendor.delete({ where: { id } });
  }
}