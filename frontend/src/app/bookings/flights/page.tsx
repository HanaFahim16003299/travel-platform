import Link from 'next/link';
import { serverApi } from '@/lib/server-api';
import type { Paginated } from '@/lib/api';
import { formatMoney } from '@/lib/itinerary-format';
import { wrap, panel, type FlightBooking } from '@/components/booking/shared';
export default async function Flights({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; page?: string }>;
}) {
  const q = await searchParams;
  const groups = ['upcoming', 'past', 'cancelled'];
  const group = groups.find((g) => g === q.group) ?? 'upcoming';
  const page = Number.isSafeInteger(Number(q.page)) && Number(q.page) > 0 ? Number(q.page) : 1;
  const href = (n: number, g = group) => '/bookings/flights?group=' + g + '&page=' + n;
  const result = await serverApi<Paginated<FlightBooking>>(
    '/flight-bookings?group=' + group + '&page=' + page,
    href(page),
  );
  return (
    <div className={wrap}>
      <h1 className="text-3xl font-bold">My flight bookings</h1>
      <nav className="flex gap-5">
        {groups.map((g) => (
          <Link
            className={'capitalize ' + (g === group ? 'font-bold text-primary-600 underline' : '')}
            key={g}
            href={href(1, g)}
          >
            {g}
          </Link>
        ))}
      </nav>
      {!result.data.length && <p>No bookings on this page.</p>}
      {result.data.map((b) => (
        <Link
          className={panel + ' block hover:border-primary-600'}
          key={b._id}
          href={'/bookings/flights/' + b._id}
        >
          <strong>
            {b.segments.map((s) => s.flightNumber).join(' / ')} · {b.bookingReference ?? 'Awaiting payment'}
          </strong>
          <p>{new Date(b.segments[0].departureAt).toUTCString()}</p>
          <p>
            {b.status.replaceAll('_', ' ')} · {formatMoney(b.totalPrice, b.currency)}
          </p>
        </Link>
      ))}
      <div className="flex gap-5">
        {page > 1 && <Link href={href(page - 1)}>← Previous</Link>}
        {page < result.meta.totalPages && <Link href={href(page + 1)}>Next →</Link>}
      </div>
    </div>
  );
}
