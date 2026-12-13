// Admin bookings page: Mohamed Elhamy (AD2)
'use client';

import { useEffect, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format-date';
import { formatMoney } from '@/lib/itinerary-format';
import { listAdminBookings } from '@/lib/admin-oversight';
import type {
  AdminBooking,
  AdminBookingStatus,
  AdminBookingType,
  FlightBookingStatus,
  HotelBookingStatus,
} from '@/types/admin-oversight';

const flightStatuses: FlightBookingStatus[] = [
  'DRAFT',
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
];

const hotelStatuses: HotelBookingStatus[] = [
  'Pending Payment',
  'Confirmed',
  'Cancelled',
  'Expired',
  'Completed',
];

const statusBadgeClasses: Record<string, string> = {
  confirmed: 'bg-green-100 text-green-800',
  completed: 'bg-green-100 text-green-800',
  pending_payment: 'bg-yellow-100 text-yellow-800',
  'pending payment': 'bg-yellow-100 text-yellow-800',
  cancelled: 'bg-red-100 text-red-800',
  expired: 'bg-gray-200 text-gray-700',
  draft: 'bg-gray-100 text-gray-800',
};

function bookingDates(booking: AdminBooking): string {
  if ('departureAt' in booking.dates) {
    const departure = booking.dates.departureAt ? formatDate(booking.dates.departureAt) : '—';
    const arrival = booking.dates.arrivalAt ? formatDate(booking.dates.arrivalAt) : '—';
    return `${departure} → ${arrival}`;
  }
  return `${formatDate(booking.dates.checkIn)} → ${formatDate(booking.dates.checkOut)}`;
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [typeFilter, setTypeFilter] = useState<'' | AdminBookingType>('');
  const [statusFilter, setStatusFilter] = useState<'' | AdminBookingStatus>('');
  const [userId, setUserId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);
  const beginFilterChange = () => {
    setLoading(true);
    setError(null);
  };

  useEffect(() => {
    let active = true;
    if (invalidDateRange) {
      return () => {
        active = false;
      };
    }

    const trimmedUserId = userId.trim();
    const validUserId = /^[a-f\d]{24}$/i.test(trimmedUserId) ? trimmedUserId : undefined;

    listAdminBookings({
      type: typeFilter || undefined,
      status: statusFilter || undefined,
      userId: validUserId,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      page,
      limit: 10,
    })
      .then((response) => {
        if (!active) return;
        setBookings(response.data);
        setMeta(response.meta);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Failed to load bookings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [typeFilter, statusFilter, userId, fromDate, toDate, page, retryCount, invalidDateRange]);

  const availableStatuses =
    typeFilter === 'flight'
      ? flightStatuses
      : typeFilter === 'hotel'
        ? hotelStatuses
        : [...flightStatuses, ...hotelStatuses];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-card border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="booking-type-filter" className="text-sm font-medium">
            Type
          </label>
          <select
            id="booking-type-filter"
            value={typeFilter}
            onChange={(event) => {
              const nextType = event.target.value as '' | AdminBookingType;
              beginFilterChange();
              setTypeFilter(nextType);
              setStatusFilter('');
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All types</option>
            <option value="flight">Flight</option>
            <option value="hotel">Hotel</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="booking-status-filter" className="text-sm font-medium">
            Status
          </label>
          <select
            id="booking-status-filter"
            value={statusFilter}
            onChange={(event) => {
              beginFilterChange();
              setStatusFilter(event.target.value as '' | AdminBookingStatus);
              setPage(1);
            }}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
          >
            <option value="">All statuses</option>
            {availableStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <Input
          label="User ID"
          value={userId}
          onChange={(event) => {
            beginFilterChange();
            setUserId(event.target.value);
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
        <LoadingState variant="skeleton" rows={5} label="Loading bookings..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            beginFilterChange();
            setRetryCount((count) => count + 1);
          }}
        />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings match these filters"
          message="Try adjusting your filters and search again."
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-muted-500">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Booked on</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bookings.map((booking) => (
                <tr key={`${booking.bookingType}-${booking.id}`} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {booking.reference ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        booking.bookingType === 'flight'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {booking.bookingType}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-medium text-gray-900">
                      {booking.userName ?? 'Unknown user'}
                    </span>
                    <span className="block text-xs text-muted-500">{booking.userId}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {booking.providerName ?? 'Unknown provider'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                    {bookingDates(booking)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                    {formatMoney(booking.amount, booking.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusBadgeClasses[booking.status.toLowerCase()] ??
                        'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-500">
                    {formatDate(booking.createdAt)}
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
        onPageChange={(nextPage) => {
          beginFilterChange();
          setPage(nextPage);
        }}
      />
    </div>
  );
}
