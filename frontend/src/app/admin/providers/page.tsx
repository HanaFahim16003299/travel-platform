'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { listAdminProviders, setProviderActive } from '@/lib/admin-api';
import type { AdminProvider, ProviderType } from '@/lib/admin-api';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/Toast';

export default function AdminProvidersPage() {
  const { showToast } = useToast();
  const [providerType, setProviderType] = useState<ProviderType>('hotel');
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingToggle, setPendingToggle] = useState<{
    provider: AdminProvider;
    nextActive: boolean;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listAdminProviders(providerType, {
        search: search.trim() || undefined,
        page,
        limit: 10,
      });
      setProviders(res.data ?? []);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load providers.');
    } finally {
      setLoading(false);
    }
  }, [providerType, search, page]);

  useEffect(() => {
    let active = true;
    listAdminProviders(providerType, {
      search: search.trim() || undefined,
      page,
      limit: 10,
    })
      .then((res) => {
        if (!active) return;
        setProviders(res.data ?? []);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Failed to load providers.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [providerType, search, page]);

  const handleConfirmToggle = async () => {
    if (!pendingToggle) return;
    setActionLoading(true);
    try {
      await setProviderActive(providerType, pendingToggle.provider._id, pendingToggle.nextActive);
      showToast(
        `${pendingToggle.provider.name} ${pendingToggle.nextActive ? 'reactivated' : 'deactivated'}`,
        'success',
      );
      setPendingToggle(null);
      await load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-card border border-gray-200 bg-white p-4">
        <div className="flex gap-2">
          <Button
            variant={providerType === 'hotel' ? 'primary' : 'secondary'}
            onClick={() => {
              setProviderType('hotel');
              setPage(1);
            }}
          >
            Hotels
          </Button>
          <Button
            variant={providerType === 'airline' ? 'primary' : 'secondary'}
            onClick={() => {
              setProviderType('airline');
              setPage(1);
            }}
          >
            Airlines
          </Button>
        </div>

        <div className="flex flex-1 items-end justify-end gap-3">
          <div className="w-full max-w-xs">
            <Input
              label={`Search ${providerType}s`}
              placeholder="Name or code..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Link
            href="/admin/providers/new"
            className="inline-flex h-10 shrink-0 items-center rounded-card bg-primary-600 px-4 text-sm font-medium text-white hover:bg-primary-700"
          >
            New provider
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingState variant="skeleton" rows={5} label={`Loading ${providerType}s...`} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : providers.length === 0 ? (
        <EmptyState
          title={`No ${providerType}s found`}
          message={`There are no ${providerType}s matching your search.`}
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-muted-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">{providerType === 'airline' ? 'Code' : 'Address'}</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {providers.map((p) => (
                <tr key={p._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {providerType === 'airline' ? p.code ?? '—' : p.address ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        p.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.isActive ? (
                      <Button
                        variant="danger"
                        size="small"
                        onClick={() => setPendingToggle({ provider: p, nextActive: false })}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="small"
                        onClick={() => setPendingToggle({ provider: p, nextActive: true })}
                      >
                        Reactivate
                      </Button>
                    )}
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

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.nextActive ? `Reactivate ${providerType}` : `Deactivate ${providerType}`}
        message={
          pendingToggle?.nextActive
            ? `Reactivate ${pendingToggle.provider.name}? Its listings will appear in search again.`
            : `Deactivate ${pendingToggle?.provider.name ?? ''}? It will be hidden from search and new bookings, while existing Confirmed bookings remain valid.`
        }
        confirmLabel={pendingToggle?.nextActive ? 'Reactivate' : 'Deactivate'}
        isLoading={actionLoading}
        onConfirm={() => void handleConfirmToggle()}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}
