import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  private get include() {
    return {
      employee: { select: { id: true, name: true, employeeCode: true } },
    };
  }

  async findAll(employeeId?: number, date?: string) {
    return this.prisma.employeeAttendance.findMany({
      where: {
        ...(employeeId && { employeeId }),
        ...(date && { attendanceDate: new Date(date) }),
      },
      include: this.include,
      orderBy: { attendanceDate: 'desc' },
    });
  }

  async findOne(id: number) {
    const a = await this.prisma.employeeAttendance.findUnique({ where: { id }, include: this.include });
    if (!a) throw new NotFoundException(`Attendance #${id} not found`);
    return a;
  }

  async create(dto: CreateAttendanceDto) {
    const emp = await this.prisma.employee.findUnique({ where: { id: dto.employeeId } });
    if (!emp) throw new NotFoundException('Employee not found');

    const existing = await this.prisma.employeeAttendance.findFirst({
      where: { employeeId: dto.employeeId, attendanceDate: new Date(dto.attendanceDate) },
    });
    if (existing) throw new ConflictException('Attendance already marked for this date');

    return this.prisma.employeeAttendance.create({
      data: {
        employeeId: dto.employeeId,
        attendanceDate: new Date(dto.attendanceDate),
        checkIn: dto.checkIn ?? null,
        checkOut: dto.checkOut ?? null,
        status: dto.status ?? 'present',
        remarks: dto.remarks ?? null,
      },
      include: this.include,
    });
  }

  async update(id: number, dto: UpdateAttendanceDto) {
    await this.findOne(id);
    return this.prisma.employeeAttendance.update({
      where: { id },
      data: {
        ...(dto.checkIn !== undefined && { checkIn: dto.checkIn }),
        ...(dto.checkOut !== undefined && { checkOut: dto.checkOut }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.remarks !== undefined && { remarks: dto.remarks }),
      },
      include: this.include,
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.employeeAttendance.delete({ where: { id } });
  }
}