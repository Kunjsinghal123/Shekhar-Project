import { api } from '../../lib/api-client';

export interface AuditLog {
  id: number;
  adminId?: number | null;
  adminName?: string | null;
  adminEmail?: string | null;
  action: string;
  entity: string;
  entityId?: number | null;
  description?: string | null;
  details?: any;
  ipAddress?: string | null;
  createdAt: string;
  admin?: {
    id: number;
    name?: string;
    email?: string;
    role?: string;
  } | null;
}

export const auditLogApi = {
  getAll: async (params?: { entity?: string; action?: string; adminId?: number; search?: string; limit?: number; offset?: number }) => {
    const res = await api.get('/audit-logs', { params });
    return res.data;
  },
};
