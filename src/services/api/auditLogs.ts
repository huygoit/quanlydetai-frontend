/**
 * API Nhật ký hệ thống (Audit Logs) — chỉ đọc, phục vụ truy vết & kiểm toán
 */
import { get } from '../request';

export interface AuditLogItem {
  id: number;
  userId: number | null;
  userName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  ipAddress: string;
  userAgent: string | null;
  createdAt: string;
}

export interface QueryAuditLogsParams {
  page?: number;
  perPage?: number;
  keyword?: string;
  userId?: number | string;
  action?: string;
  entityType?: string;
  startDate?: string;
  endDate?: string;
}

export interface AuditLogsListResponse {
  success: boolean;
  data: AuditLogItem[];
  meta: {
    total: number;
    currentPage: number;
    perPage: number;
    lastPage: number;
  };
  filters?: {
    actions: string[];
    entityTypes: string[];
  };
}

export async function queryAuditLogs(
  params?: QueryAuditLogsParams,
): Promise<AuditLogsListResponse> {
  return get<AuditLogsListResponse>('/api/admin/audit-logs', params);
}
