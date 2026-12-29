import { useQuery } from '@tanstack/react-query';
import { auditLogApi } from './auditLog.api';

const KEY = 'audit-logs';

export const useAuditLogs = (params?: { entity?: string; action?: string; adminId?: number; search?: string; limit?: number; offset?: number }) =>
  useQuery({
    queryKey: [KEY, params],
    queryFn: () => auditLogApi.getAll(params),
  });
