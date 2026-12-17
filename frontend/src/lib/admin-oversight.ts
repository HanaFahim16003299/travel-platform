// Admin oversight API wrappers: Mohamed Elhamy (AD2)
import { api } from '@/lib/api';
import type { Paginated } from '@/lib/api';
import type {
  AdminBooking,
  AdminBookingStatus,
  AdminBookingType,
  AuditLogEntry,
  ContentReport,
  KnownAdminAuditAction,
  ReportAction,
  ReportStatus,
  ReportTargetType,
  ReportedContent,
} from '@/types/admin-oversight';

function toQuery(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const serialized = query.toString();
  return serialized ? `?${serialized}` : '';
}

export function listAdminBookings(params: {
  type?: AdminBookingType;
  status?: AdminBookingStatus;
  userId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}) {
  return api<Paginated<AdminBooking>>(`/admin/bookings${toQuery(params)}`);
}

export function listReports(params: {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  page?: number;
  limit?: number;
}) {
  return api<Paginated<ContentReport>>(`/admin/reports${toQuery(params)}`);
}

export function reviewReport(
  id: string,
  input: { action: ReportAction; adminNote?: string },
) {
  return api<ContentReport>(`/admin/reports/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    json: input,
  });
}

export function getReportedContent(type: ReportTargetType, id: string) {
  return api<ReportedContent>(
    `/admin/content/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
  );
}

// GEN-10: an admin hides a post, comment, review or itinerary without a report.
// The backend also writes the audit log and notifies the author.
export function hideContent(type: ReportTargetType, id: string) {
  return api<{ message: string }>(
    `/admin/content/${encodeURIComponent(type)}/${encodeURIComponent(id)}/hide`,
    { method: 'PATCH' },
  );
}

export function listAuditLogs(params: {
  actorId?: string;
  action?: KnownAdminAuditAction | string;
  targetType?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  return api<Paginated<AuditLogEntry>>(`/admin/audit-logs${toQuery(params)}`);
}
