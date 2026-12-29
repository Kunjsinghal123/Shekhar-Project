import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface CreateAuditLogOptions {
  adminId?: number;
  adminName?: string;
  adminEmail?: string;
  action: string;
  entity: string;
  entityId?: number;
  description?: string;
  details?: any;
  ipAddress?: string;
}

@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async log(options: CreateAuditLogOptions) {
    try {
      return await this.prisma.auditLog.create({
        data: {
          adminId: options.adminId,
          adminName: options.adminName,
          adminEmail: options.adminEmail,
          action: options.action,
          entity: options.entity,
          entityId: options.entityId,
          description: options.description,
          details: options.details ? JSON.parse(JSON.stringify(options.details)) : undefined,
          ipAddress: options.ipAddress,
        },
      });
    } catch (err) {
      console.error('[AuditLogService] Failed to record log:', err);
    }
  }

  async findAll(query: {
    entity?: string;
    action?: string;
    adminId?: number;
    search?: string;
    limit?: number;
    offset?: number;
  }) {
    const { entity, action, adminId, search } = query;

    const limitNum = !isNaN(Number(query.limit)) && Number(query.limit) > 0 ? Number(query.limit) : 50;
    const offsetNum = !isNaN(Number(query.offset)) && Number(query.offset) >= 0 ? Number(query.offset) : 0;

    const where: any = {};
    if (entity) where.entity = entity;
    if (action) where.action = action;
    if (adminId && !isNaN(Number(adminId))) where.adminId = Number(adminId);

    if (search) {
      where.OR = [
        { description: { contains: search, mode: 'insensitive' } },
        { adminName: { contains: search, mode: 'insensitive' } },
        { adminEmail: { contains: search, mode: 'insensitive' } },
        { entity: { contains: search, mode: 'insensitive' } },
        { action: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limitNum,
        skip: offsetNum,
        include: {
          admin: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      }),
    ]);

    return { success: true, total, data };
  }
}
