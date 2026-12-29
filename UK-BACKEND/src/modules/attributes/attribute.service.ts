import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';

@Injectable()
export class AttributeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAttributeDto) {
    const code = dto.code.trim().toLowerCase();
    const existing = await this.prisma.attribute.findUnique({ where: { code } });
    if (existing) throw new ConflictException('Attribute with this code already exists');
    return this.prisma.attribute.create({
      data: { code, label: dto.label.trim(), dataType: dto.dataType, scope: dto.scope, isVariant: dto.isVariant ?? false, status: dto.status ?? 'active' },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async findAll(showAll = true) {
    return this.prisma.attribute.findMany({
      where: showAll ? undefined : { status: 'active' },
      orderBy: { id: 'desc' },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async findOne(id: number) {
    const attribute = await this.prisma.attribute.findUnique({
      where: { id },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!attribute) throw new NotFoundException('Attribute not found');
    return attribute;
  }

  async update(id: number, dto: UpdateAttributeDto) {
    await this.findOne(id);
    if (dto.code) {
      const duplicate = await this.prisma.attribute.findFirst({ where: { code: dto.code.trim().toLowerCase(), NOT: { id } } });
      if (duplicate) throw new ConflictException('Another attribute with this code already exists');
    }
    return this.prisma.attribute.update({
      where: { id },
      data: { ...dto, code: dto.code?.trim().toLowerCase(), label: dto.label?.trim() },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.attribute.delete({ where: { id } });
  }
}