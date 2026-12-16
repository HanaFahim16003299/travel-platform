'use client';
// Task 79 (HTL-08): see each room's nights as Available / Booked / Blocked. Hana Tarek
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { moderatorErrorMessage } from '@/lib/moderator-errors';
import { getRoomStatus } from '@/lib/hotel-moderator-api';
import type { NightStatus, RoomStatusRow } from '@/lib/hotel-moderator-api';
import type { Paginated } from '@/lib/api';

const PAGE_SIZE = 10;
const MAX_NIGHTS = 31;
const DAY_MS = 24 * 60 * 60 * 1000;

// "YYYY-MM-DD" helpers. Working in UTC keeps every day exactly 24 hours long.
const today = () => new Date().toLocaleDateString('en-CA');
const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY_MS;
const label = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

const STATUS_STYLE: Record<NightStatus | 'CLOSED', { text: string; letter: string; className: string }> = {
  AVAILABLE: { text: 'Available', letter: 'A', className: 'bg-primary-100 text-primary-800' },
  BOOKED: { text: 'Booked', letter: 'B', className: 'bg-amber-100 text-amber-800' },
  BLOCKED: { text: 'Blocked', letter: 'X', className: 'bg-gray-300 text-gray-800' },
  CLOSED: { text: 'Not open', letter: '–', className: 'bg-white text-gray-300' },
};

export default function RoomStatusPage() {
  const { user } = useAuth();
  const hotelId = user?.assignedProvider?.providerId ?? '';

  // What is typed in the two date boxes.
  const [draft, setDraft] = useState({ startDate: today(), endDate: addDays(today(), 14) });
  // The range that is actually shown (changes only when "Show" is clicked).
  const [range, setRange] = useState(draft);
  const [rangeError, setRangeError] = useState('');

  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<RoomStatusRow> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getRoomStatus(hotelId, { ...range, page, limit: PAGE_SIZE })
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
  }, [hotelId, range, page, reloadKey]);

  function show(event: FormEvent) {
    event.preventDefault();
    const nights = daysBetween(draft.startDate, draft.endDate);
    if (!draft.startDate || !draft.endDate) return setRangeError('Choose both dates.');
    if (nights < 1) return setRangeError('The end date must be after the start date.');
    if (nights > MAX_NIGHTS) return setRangeError(`Show at most ${MAX_NIGHTS} nights at a time.`);
    setRangeError('');
    setLoading(true);
    setPage(1);
    setRange({ ...draft });
  }

  function retry() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  // One column per night: from the start date up to (not including) the end date.
  const dates = Array.from({ length: daysBetween(range.startDate, range.endDate) }, (_, i) => addDays(range.startDate, i));

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Room status</h2>
        <p className="text-sm text-muted-500">See which nights are available, booked or blocked for every room.</p>
      </div>

      <form onSubmit={show} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input
          label="From"
          type="date"
          value={draft.startDate}
          onChange={(e) => setDraft((d) => ({ ...d, startDate: e.target.value }))}
        />
        <Input
          label="To (not included)"
          type="date"
          min={draft.startDate}
          value={draft.endDate}
          onChange={(e) => setDraft((d) => ({ ...d, endDate: e.target.value }))}
        />
        <Button type="submit">Show</Button>
      </form>
      {rangeError && (
        <p role="alert" className="text-sm text-danger-600">
          {rangeError}
        </p>
      )}

      <ul className="flex flex-wrap gap-3 text-sm" aria-label="Legend">
        {Object.values(STATUS_STYLE).map((s) => (
          <li key={s.text} className="flex items-center gap-2">
            <span className={`inline-flex h-6 w-6 items-center justify-center rounded border border-gray-200 text-xs font-semibold ${s.className}`}>
              {s.letter}
            </span>
            {s.text}
          </li>
        ))}
      </ul>

      {loading ? (
        <LoadingState label="Loading room status..." variant="skeleton" />
      ) : error || !result ? (
        <ErrorState title="Could not load room status" message={error ?? undefined} onRetry={retry} />
      ) : result.data.length === 0 ? (
        <EmptyState title="No rooms yet" message="Add rooms on the Rooms page to see their status here." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-card border border-gray-200 bg-white">
            <table className="border-collapse text-sm">
              <caption className="sr-only">
                Room status from {label(range.startDate, { day: 'numeric', month: 'long' })} to{' '}
                {label(addDays(range.endDate, -1), { day: 'numeric', month: 'long' })}
              </caption>
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th scope="col" className="sticky left-0 z-10 bg-gray-50 px-4 py-2 text-left font-semibold">
                    Room
                  </th>
                  {dates.map((date) => (
                    <th key={date} scope="col" className="min-w-10 px-1 py-2 text-center text-xs font-medium text-gray-600">
                      <span className="block">{label(date, { weekday: 'short' })}</span>
                      <span className="block text-gray-900">{label(date, { day: 'numeric', month: 'short' })}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.data.map((room) => {
                  const byDate = new Map(room.nights.map((night) => [night.date.slice(0, 10), night]));
                  return (
                    <tr key={room.roomId} className="border-b border-gray-100">
                      <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-2 text-left font-medium whitespace-nowrap">
                        {room.name}
                        {!room.isActive && (
                          <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">Inactive</span>
                        )}
                      </th>
                      {dates.map((date) => {
                        const night = byDate.get(date);
                        const style = STATUS_STYLE[night?.status ?? 'CLOSED'];
                        const reference = night?.bookingReference ? ` (${night.bookingReference})` : '';
                        const description = `${room.name}, ${label(date, { day: 'numeric', month: 'long' })}: ${style.text}${reference}`;
                        return (
                          <td key={date} className="p-0.5">
                            <span
                              title={description}
                              aria-label={description}
                              className={`flex h-8 min-w-9 items-center justify-center rounded border border-gray-200 text-xs font-semibold ${style.className}`}
                            >
                              {style.letter}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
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