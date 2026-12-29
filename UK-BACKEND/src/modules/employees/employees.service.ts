import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: string) {
    return this.prisma.employee.findMany({
      where: {
        ...(status && { status }),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const emp = await this.prisma.employee.findUnique({
      where: { id },
    });
    if (!emp) throw new NotFoundException(`Employee #${id} not found`);
    return emp;
  }

  async create(dto: CreateEmployeeDto) {
    if (dto.employeeCode) {
      const existing = await this.prisma.employee.findUnique({
        where: { employeeCode: dto.employeeCode },
      });
      if (existing) throw new ConflictException('Employee code already in use');
    }

    return this.prisma.employee.create({
      data: {
        employeeCode: dto.employeeCode ?? null,
        name:         dto.name,
        mobile:       dto.mobile      ?? null,
        email:        dto.email       ?? null,
        address:      dto.address     ?? null,
        designation:  dto.designation ?? null,
        salary:       dto.salary      ?? null,
        joiningDate:  dto.joiningDate ? new Date(dto.joiningDate) : null,
        status:       dto.status      ?? 'active',
      },
    });
  }

  async update(id: number, dto: UpdateEmployeeDto) {
    await this.findOne(id);

    if (dto.employeeCode) {
      const existing = await this.prisma.employee.findFirst({
        where: { employeeCode: dto.employeeCode, NOT: { id } },
      });
      if (existing) throw new ConflictException('Employee code already in use');
    }

    return this.prisma.employee.update({
      where: { id },
      data: {
        ...(dto.employeeCode !== undefined && { employeeCode: dto.employeeCode }),
        ...(dto.name         !== undefined && { name:         dto.name }),
        ...(dto.mobile       !== undefined && { mobile:       dto.mobile }),
        ...(dto.email        !== undefined && { email:        dto.email }),
        ...(dto.address      !== undefined && { address:      dto.address }),
        ...(dto.designation  !== undefined && { designation:  dto.designation }),
        ...(dto.salary       !== undefined && { salary:       dto.salary }),
        ...(dto.joiningDate  !== undefined && {
          joiningDate: dto.joiningDate ? new Date(dto.joiningDate) : null,
        }),
        ...(dto.status       !== undefined && { status:       dto.status }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    // EmployeeAttendance now has onDelete: Cascade in schema —
    // attendance records are deleted automatically, no manual check needed
    return this.prisma.employee.delete({ where: { id } });
  }
}