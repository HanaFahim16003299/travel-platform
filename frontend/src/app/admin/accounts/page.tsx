'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  listAdminAccounts,
  reactivateAccount,
  resetUserPassword,
  suspendAccount,
} from '@/lib/admin-api';
import type { AdminAccount } from '@/lib/admin-api';
import { ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format-date';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/Toast';

type PendingAction =
  | { kind: 'suspend'; account: AdminAccount }
  | { kind: 'reactivate'; account: AdminAccount }
  | { kind: 'reset'; account: AdminAccount }
  | null;

const statusBadgeClasses: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  suspended: 'bg-red-100 text-red-800',
  deactivated: 'bg-gray-200 text-gray-700',
};

export default function AdminAccountsPage() {
  const { showToast } = useToast();
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    email: string;
    password: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminAccounts({
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit: 10,
      });
      setAccounts(res.data ?? []);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load accounts.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, page]);

  useEffect(() => {
    let active = true;
    listAdminAccounts({
      search: search.trim() || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
      page,
      limit: 10,
    })
      .then((res) => {
        if (!active) return;
        setAccounts(res.data ?? []);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Failed to load accounts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, roleFilter, statusFilter, page]);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setActionLoading(true);
    try {
      if (pendingAction.kind === 'suspend') {
        await suspendAccount(pendingAction.account._id, suspendReason.trim() || undefined);
        showToast(`Suspended ${pendingAction.account.email}`, 'success');
      } else if (pendingAction.kind === 'reactivate') {
        await reactivateAccount(pendingAction.account._id);
        showToast(`Reactivated ${pendingAction.account.email}`, 'success');
      } else {
        const res = await resetUserPassword(pendingAction.account._id);
        setTempPasswordInfo({
          email: pendingAction.account.email,
          password: res.temporaryPassword,
        });
        showToast(`Temporary password generated for ${pendingAction.account.email}`, 'success');
      }
      setPendingAction(null);
      setSuspendReason('');
      await load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-card border border-gray-200 bg-white p-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <Input
            label="Search accounts"
            placeholder="Name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="role-filter" className="text-sm font-medium">
            Role
          </label>
          <select
            id="role-filter"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All roles</option>
            <option value="user">User</option>
            <option value="airline_moderator">Airline Moderator</option>
            <option value="hotel_moderator">Hotel Moderator</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="status-filter" className="text-sm font-medium">
            Status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState variant="skeleton" rows={5} label="Loading accounts..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : accounts.length === 0 ? (
        <EmptyState title="No accounts found" message="Try adjusting your search or filter criteria." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-muted-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {accounts.map((acc) => (
                <tr key={acc._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {acc.firstName} {acc.lastName}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{acc.email}</td>
                  <td className="px-4 py-3 text-gray-700">{acc.role}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusBadgeClasses[acc.status] ?? 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {acc.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-500">{formatDate(acc.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {acc.role !== 'admin' && acc.status === 'active' && (
                        <Button
                          variant="danger"
                          size="small"
                          onClick={() => setPendingAction({ kind: 'suspend', account: acc })}
                        >
                          Suspend
                        </Button>
                      )}
                      {acc.role !== 'admin' && acc.status === 'suspended' && (
                        <Button
                          variant="secondary"
                          size="small"
                          onClick={() => setPendingAction({ kind: 'reactivate', account: acc })}
                        >
                          Reactivate
                        </Button>
                      )}
                      {acc.role !== 'admin' && (
                        <Button
                          variant="secondary"
                          size="small"
                          onClick={() => setPendingAction({ kind: 'reset', account: acc })}
                        >
                          Reset password
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        limit={meta.limit}
        onPageChange={setPage}
      />

      {pendingAction?.kind === 'suspend' && (
        <Modal
          open
          title={`Suspend ${pendingAction.account.email}`}
          onClose={() => {
            setPendingAction(null);
            setSuspendReason('');
          }}
        >
          <p className="mb-4 text-sm text-muted-500">
            Suspended users and moderators cannot log in until reactivated.
          </p>
          <Input
            label="Reason (optional)"
            placeholder="Reason for suspension"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
          />
          <div className="mt-6 flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setPendingAction(null);
                setSuspendReason('');
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" isLoading={actionLoading} onClick={() => void handleConfirmAction()}>
              Suspend account
            </Button>
          </div>
        </Modal>
      )}

      <ConfirmDialog
        open={pendingAction?.kind === 'reactivate'}
        title="Reactivate account"
        message={`Reactivate ${pendingAction?.account.email ?? ''}? They will be able to log in again.`}
        confirmLabel="Reactivate"
        isLoading={actionLoading}
        onConfirm={() => void handleConfirmAction()}
        onCancel={() => setPendingAction(null)}
      />

      <ConfirmDialog
        open={pendingAction?.kind === 'reset'}
        title="Reset user password"
        message={`Generate a new temporary password for ${pendingAction?.account.email ?? ''}? They will be required to change it on next login.`}
        confirmLabel="Reset password"
        isLoading={actionLoading}
        onConfirm={() => void handleConfirmAction()}
        onCancel={() => setPendingAction(null)}
      />

      <Modal
        open={tempPasswordInfo !== null}
        title="Temporary password generated"
        onClose={() => setTempPasswordInfo(null)}
      >
        <p className="text-sm text-gray-700">
          Share this temporary password securely with <strong>{tempPasswordInfo?.email}</strong>.
          For security, it is shown <strong>only once</strong>.
        </p>
        <div className="mt-4 flex items-center justify-between rounded-card border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-sm">
          <span>{tempPasswordInfo?.password}</span>
          <Button
            variant="secondary"
            size="small"
            onClick={() => {
              if (tempPasswordInfo) {
                void navigator.clipboard.writeText(tempPasswordInfo.password);
                showToast('Copied temporary password', 'info');
              }
            }}
          >
            Copy
          </Button>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => setTempPasswordInfo(null)}>Done</Button>
        </div>
      </Modal>
    </div>
  );
}
