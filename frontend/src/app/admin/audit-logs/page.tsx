// Admin audit logs page: Mohamed Elhamy (AD2)
'use client';

import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { ApiError } from '@/lib/api';
import { listAuditLogs } from '@/lib/admin-oversight';
import type { AuditLogEntry, KnownAdminAuditAction } from '@/types/admin-oversight';

const knownActions: KnownAdminAuditAction[] = [
  'PROVIDER_REACTIVATED',
  'PROVIDER_DEACTIVATED',
  'MODERATOR_CREATED',
  'ACCOUNT_SUSPENDED',
  'ACCOUNT_REACTIVATED',
  'PASSWORD_RESET_BY_ADMIN',
  'CONTENT_DELETED',
  'CONTENT_HIDDEN',
  'CONTENT_REPORT_DISMISSED',
];

const targetTypes = ['user', 'airline', 'hotel', 'post', 'comment', 'review', 'itinerary'];

function formatUtcDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
}

function hasMetadata(metadata: Record<string, unknown> | undefined): boolean {
  return Boolean(metadata && Object.keys(metadata).length > 0);
}

function actorDetails(entry: AuditLogEntry): {
  name: string;
  email?: string;
  role?: string;
} {
  if (typeof entry.actor !== 'object' || entry.actor === null) {
    return { name: 'System/Unknown' };
  }

  const actor = entry.actor;
  const name = [actor.firstName, actor.lastName].filter(Boolean).join(' ');
  const role = actor.role ?? entry.actorRole;
  if (!name && !actor.email && !role) return { name: 'System/Unknown' };

  return {
    name: name || 'Unknown user',
    email: actor.email,
    role,
  };
}

export default function AdminAuditLogsPage() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [actionFilter, setActionFilter] = useState<'' | KnownAdminAuditAction>('');
  const [targetTypeFilter, setTargetTypeFilter] = useState('');
  const [actorId, setActorId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);

  useEffect(() => {
    let active = true;
    if (invalidDateRange) {
      return () => {
        active = false;
      };
    }

    const trimmedActorId = actorId.trim();
    const validActorId = /^[a-f\d]{24}$/i.test(trimmedActorId) ? trimmedActorId : undefined;
    const from = fromDate ? new Date(`${fromDate}T00:00:00.000Z`).toISOString() : undefined;
    const to = toDate ? new Date(`${toDate}T23:59:59.999Z`).toISOString() : undefined;

    listAuditLogs({
      actorId: validActorId,
      action: actionFilter || undefined,
      targetType: targetTypeFilter || undefined,
      from,
      to,
      page,
      limit: 10,
    })
      .then((response) => {
        if (!active) return;
        setEntries(response.data);
        setMeta(response.meta);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Failed to load audit logs.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    actionFilter,
    targetTypeFilter,
    actorId,
    fromDate,
    toDate,
    page,
    reloadCount,
    invalidDateRange,
  ]);

  const beginFilterChange = () => {
    setLoading(true);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-card border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="audit-action-filter" className="text-sm font-medium">
            Action
          </label>
          <select
            id="audit-action-filter"
            value={actionFilter}
            onChange={(event) => {
              beginFilterChange();
              setActionFilter(event.target.value as '' | KnownAdminAuditAction);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All actions</option>
            {knownActions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="audit-target-filter" className="text-sm font-medium">
            Target type
          </label>
          <select
            id="audit-target-filter"
            value={targetTypeFilter}
            onChange={(event) => {
              beginFilterChange();
              setTargetTypeFilter(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All target types</option>
            {targetTypes.map((targetType) => (
              <option key={targetType} value={targetType}>
                {targetType}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="Actor ID"
          value={actorId}
          onChange={(event) => {
            beginFilterChange();
            setActorId(event.target.value);
            setPage(1);
          }}
          placeholder="24-character ID"
          hint="Only a valid 24-character ID is used as a filter."
        />
        <Input
          label="From date"
          type="date"
          value={fromDate}
          onChange={(event) => {
            beginFilterChange();
            setFromDate(event.target.value);
            setPage(1);
          }}
        />
        <Input
          label="To date"
          type="date"
          value={toDate}
          onChange={(event) => {
            beginFilterChange();
            setToDate(event.target.value);
            setPage(1);
          }}
        />
      </div>

      {invalidDateRange && (
        <p role="alert" className="text-sm text-danger-600">
          From date must be on or before to date.
        </p>
      )}

      {invalidDateRange ? null : loading ? (
        <LoadingState variant="skeleton" rows={5} label="Loading audit logs..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            beginFilterChange();
            setReloadCount((count) => count + 1);
          }}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No audit logs found"
          message="There are no admin actions matching these filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-muted-500">
              <tr>
                <th className="px-4 py-3">When (UTC)</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {entries.map((entry) => {
                const actor = actorDetails(entry);
                return (
                  <tr key={entry._id} className="align-top hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      {formatUtcDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-gray-900">{actor.name}</span>
                      {actor.email && (
                        <span className="block text-muted-500">{actor.email}</span>
                      )}
                      {actor.role && (
                        <span className="block text-xs text-muted-500">{actor.role}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{entry.action}</td>
                    <td className="px-4 py-3 text-gray-700">
                      <span className="block">{entry.targetType}</span>
                      <span className="block break-all font-mono text-xs text-muted-500">
                        {entry.targetId ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {hasMetadata(entry.metadata) ? (
                        <details className="max-w-sm">
                          <summary className="cursor-pointer text-primary-600">View metadata</summary>
                          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-card bg-gray-50 p-3 text-xs text-gray-800">
                            {JSON.stringify(entry.metadata, null, 2)}
                          </pre>
                        </details>
                      ) : (
                        <span className="text-muted-500">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        limit={meta.limit}
        onPageChange={(nextPage) => {
          beginFilterChange();
          setPage(nextPage);
        }}
      />
    </div>
  );
}
