'use client';
// Tasks 75 + 77 (HTL-22): the reservations made at the moderator's hotel. Hana Tarek
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { BookingStatusBadge } from '@/components/hotels/BookingStatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { PLATFORM_CURRENCY, stayDates } from '@/lib/hotel-bookings';
import { formatMoney } from '@/lib/itinerary-format';
import { moderatorErrorMessage } from '@/lib/moderator-errors';
import { RESERVATION_STATUSES, listReservations } from '@/lib/hotel-moderator-api';
import type { Reservation, ReservationStatus } from '@/lib/hotel-moderator-api';
import type { Paginated } from '@/lib/api';

const PAGE_SIZE = 10;

const guestName = (r: Reservation) => (r.userId ? `${r.userId.firstName} ${r.userId.lastName}` : 'Guest account removed');
const roomNames = (r: Reservation) => r.rooms.map((room) => room.roomName).join(', ');
const nightsText = (r: Reservation) => `${r.nights} ${r.nights === 1 ? 'night' : 'nights'}`;

function Reference({ reservation }: { reservation: Reservation }) {
  return reservation.bookingReference ? (
    <span className="font-mono text-xs">{reservation.bookingReference}</span>
  ) : (
    <span className="text-xs text-muted-500">Not paid yet</span>
  );
}

export default function HotelReservationsPage() {
  const { user } = useAuth();
  const hotelId = user?.assignedProvider?.providerId ?? '';

  const [status, setStatus] = useState<ReservationStatus | ''>('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Reservation> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    listReservations(hotelId, { status: status || undefined, page, limit: PAGE_SIZE })
      .then((found) => {
        if (!active) return;
        setResult(found);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(moderatorErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hotelId, status, page, reloadKey]);

  function changeStatus(next: ReservationStatus | '') {
    setLoading(true);
    setPage(1);
    setStatus(next);
  }

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Reservations</h2>
          <p className="text-sm text-muted-500">Bookings made at your hotel, latest check-in first.</p>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="reservation-status" className="text-sm font-medium">Status</label>
          <select
            id="reservation-status"
            value={status}
            onChange={(e) => changeStatus(e.target.value as ReservationStatus | '')}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-offset-1 focus:outline-primary-600"
          >
            <option value="">All (except expired)</option>
            {RESERVATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading reservations..." variant="skeleton" />
      ) : error || !result ? (
        <ErrorState title="Could not load reservations" message={error ?? undefined} onRetry={retry} />
      ) : result.data.length === 0 ? (
        <EmptyState
          title={status ? `No ${status.toLowerCase()} reservations` : 'No reservations yet'}
          message={status ? 'Try another status, or show all reservations.' : 'Bookings made by guests will appear here.'}
        />
      ) : (
        <>
          <p className="text-sm text-muted-500">
            {result.meta.total} {result.meta.total === 1 ? 'reservation' : 'reservations'}
          </p>

          {/* Phones: one card per reservation */}
          <ul className="space-y-3 md:hidden">
            {result.data.map((r) => (
              <li key={r._id} className="rounded-card border border-gray-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-900">{guestName(r)}</p>
                    <Reference reservation={r} />
                  </div>
                  <BookingStatusBadge status={r.status} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div className="col-span-2">
                    <dt className="text-muted-500">Stay</dt>
                    <dd>
                      {stayDates(r)} ({nightsText(r)})
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted-500">Rooms</dt>
                    <dd>{roomNames(r)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-500">Guests</dt>
                    <dd>{r.guests}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-500">Total</dt>
                    <dd className="font-medium">{formatMoney(r.totalPrice, PLATFORM_CURRENCY)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>

          {/* Tablets and computers: a table */}
          <div className="hidden overflow-x-auto rounded-card border border-gray-200 bg-white md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Reference</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Guest</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Stay</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Rooms</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Guests</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Total</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {result.data.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3">
                      <Reference reservation={r} />
                    </td>
                    <td className="px-4 py-3">{guestName(r)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {stayDates(r)}
                      <span className="block text-xs text-muted-500">{nightsText(r)}</span>
                    </td>
                    <td className="px-4 py-3">{roomNames(r)}</td>
                    <td className="px-4 py-3">{r.guests}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatMoney(r.totalPrice, PLATFORM_CURRENCY)}</td>
                    <td className="px-4 py-3">
                      <BookingStatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
    </section>
  );
}