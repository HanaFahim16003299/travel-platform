'use client';
// Task 84 (FLT-29): bookings on one flight + passenger list download. Hana Tarek
import { useEffect, useState } from 'react';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { airlineErrorMessage } from '@/lib/airline-moderator-errors';
import { CABIN_CLASSES, listFlightBookings, passengerExportUrl } from '@/lib/airline-moderator-api';
import type { FlightBookingView } from '@/lib/airline-moderator-api';
import type { Paginated } from '@/lib/api';

const PAGE_SIZE = 10;
const classLabel = (value: string | null) => CABIN_CLASSES.find((c) => c.value === value)?.label ?? '—';

export function FlightBookings({ flightId, flightNumber }: { flightId: string; flightNumber: string }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<FlightBookingView> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    listFlightBookings(flightId, { page, limit: PAGE_SIZE })
      .then((found) => {
        if (!active) return;
        setResult(found);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(airlineErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [flightId, page, reloadKey]);

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  const hasBookings = (result?.meta.total ?? 0) > 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Bookings</h3>
          <p className="text-sm text-muted-500">Paid (confirmed) and cancelled bookings, newest first.</p>
        </div>
        {hasBookings && (
          <a
            href={passengerExportUrl(flightId)}
            download={`${flightNumber}-passengers.csv`}
            className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-card border border-gray-300 bg-white px-4 text-sm font-medium text-gray-900 hover:bg-primary-50"
          >
            Download passenger list (CSV)
          </a>
        )}
      </div>

      {loading ? (
        <LoadingState label="Loading bookings..." variant="skeleton" />
      ) : error || !result ? (
        <ErrorState title="Could not load bookings" message={error ?? undefined} onRetry={retry} />
      ) : result.data.length === 0 ? (
        <EmptyState title="No bookings yet" message="Paid bookings on this flight will appear here." />
      ) : (
        <>
          <ul className="space-y-3">
            {result.data.map((b) => (
              <li key={b.id} className="rounded-card border border-gray-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-semibold text-gray-900">{b.bookingReference ?? 'No reference'}</p>
                    <p className="text-sm text-muted-500">
                      {classLabel(b.cabin)} · {b.seats} {b.seats === 1 ? 'seat' : 'seats'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      b.status === 'Confirmed' ? 'bg-primary-100 text-primary-700' : 'bg-red-50 text-danger-700'
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-gray-100 text-sm">
                  {b.passengers.map((p, index) => (
                    <li key={`${b.id}-${index}`} className="flex flex-wrap justify-between gap-2 py-1.5">
                      <span>
                        {p.firstName} {p.lastName} <span className="capitalize text-muted-500">({p.type})</span>
                      </span>
                      <span className="font-mono text-xs text-muted-500">{p.ticketNumber ?? 'No ticket yet'}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <Pagination
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            total={result.meta.total}
            limit={PAGE_SIZE}
            onPageChange={(next) => {
              setLoading(true);
              setPage(next);
            }}
          />
        </>
      )}
    </div>
  );
}