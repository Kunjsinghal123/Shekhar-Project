import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAttributeOptionDto } from './dto/create-attribute-option.dto';
import { UpdateAttributeOptionDto } from './dto/update-attribute-option.dto';

@Injectable()
export class AttributeOptionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAttributeOptionDto) {
    const attribute = await this.prisma.attribute.findUnique({ where: { id: dto.attributeId } });
    if (!attribute) throw new NotFoundException('Attribute not found');
    const existing = await this.prisma.attributeOption.findFirst({ where: { attributeId: dto.attributeId, value: dto.value.toLowerCase() } });
    if (existing) throw new ConflictException('An option with this value already exists for this attribute');
    return this.prisma.attributeOption.create({
      data: { attributeId: dto.attributeId, value: dto.value.toLowerCase(), label: dto.label, sortOrder: dto.sortOrder ?? 0 },
      include: { attribute: { select: { id: true, code: true, label: true } } },
    });
  }

  async findAll(attributeId?: number) {
    return this.prisma.attributeOption.findMany({
      where: attributeId ? { attributeId } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: { attribute: { select: { id: true, code: true, label: true } } },
    });
  }

  async findOne(id: number) {
    const option = await this.prisma.attributeOption.findUnique({
      where: { id },
      include: { attribute: { select: { id: true, code: true, label: true } } },
    });
    if (!option) throw new NotFoundException('Attribute option not found');
    return option;
  }

  async update(id: number, dto: UpdateAttributeOptionDto) {
    const existing = await this.findOne(id);
    if (dto.attributeId) {
      const attribute = await this.prisma.attribute.findUnique({ where: { id: dto.attributeId } });
      if (!attribute) throw new NotFoundException('Attribute not found');
    }
    if (dto.value) {
      const duplicate = await this.prisma.attributeOption.findFirst({
        where: { attributeId: dto.attributeId ?? existing.attributeId, value: dto.value.toLowerCase(), NOT: { id } },
      });
      if (duplicate) throw new ConflictException('Another option with this value already exists');
    }
    return this.prisma.attributeOption.update({
      where: { id },
      data: { ...dto, value: dto.value?.toLowerCase() },
      include: { attribute: { select: { id: true, code: true, label: true } } },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    const usageCount = await this.prisma.variantAttributeValue.count({ where: { optionId: id } });
    if (usageCount > 0) throw new BadRequestException('Cannot delete option because it is being used by variants');
    return this.prisma.attributeOption.delete({ where: { id } });
  }
}