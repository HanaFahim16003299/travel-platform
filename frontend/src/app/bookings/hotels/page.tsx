// My hotel bookings, grouped Upcoming / Past / Cancelled (HTL-20): Joumana Hozayen (HT2)
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookingStatusBadge } from '@/components/hotels/BookingStatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLinks } from '@/components/ui/PageLinks';
import type { Paginated } from '@/lib/api';
import { bookingHotel, stayDates } from '@/lib/hotel-bookings';
import { formatMoney } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import { firstValue, parsePage } from '@/lib/search-params';
import { serverApi } from '@/lib/server-api';
import type { HotelBooking, HotelBookingGroup } from '@/types/hotel-booking';

export const metadata: Metadata = {
  title: 'My hotel bookings',
  robots: { index: false },
};

const PAGE_SIZE = 10;
const TABS: { group: HotelBookingGroup; label: string }[] = [
  { group: 'upcoming', label: 'Upcoming' },
  { group: 'past', label: 'Past' },
  { group: 'cancelled', label: 'Cancelled' },
];

const EMPTY_MESSAGES: Record<HotelBookingGroup, string> = {
  upcoming: 'You have no upcoming hotel stays.',
  past: 'Your finished stays will show up here.',
  cancelled: 'You have no cancelled or expired bookings.',
};

function listHref(group: HotelBookingGroup, page = 1) {
  return `/bookings/hotels?group=${group}${page > 1 ? `&page=${page}` : ''}`;
}

// Dynamic SSR: private, per-user data that must be exact, read on every request.
export default async function MyHotelBookingsPage({ searchParams }: PageProps<'/bookings/hotels'>) {
  const query = await searchParams;
  const asked = firstValue(query.group);
  const group: HotelBookingGroup = TABS.some((tab) => tab.group === asked) ? (asked as HotelBookingGroup) : 'upcoming';
  const page = parsePage(query.page);
  const result = await serverApi<Paginated<HotelBooking>>(
    `/hotel-bookings?group=${group}&page=${page}&limit=${PAGE_SIZE}`,
    listHref(group, page),
  );

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-bold">My hotel bookings</h1>

      <nav aria-label="Booking groups" className="flex gap-2 border-b border-gray-200">
        {TABS.map((tab) => (
          <Link
            key={tab.group}
            href={listHref(tab.group)}
            aria-current={tab.group === group ? 'page' : undefined}
            className={`-mb-px border-b-2 px-4 py-2 font-medium ${
              tab.group === group ? 'border-primary-600 text-primary-700' : 'border-transparent text-muted-500 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {result.data.length === 0 ? (
        <EmptyState
          title={page > 1 ? 'No bookings on this page' : 'Nothing here yet'}
          message={page > 1 ? 'This page is past your last booking.' : EMPTY_MESSAGES[group]}
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {result.data.map((booking) => {
              const hotel = bookingHotel(booking);
              return (
                <li key={booking._id}>
                  <Link
                    href={`/bookings/hotels/${booking._id}`}
                    className="flex flex-col gap-2 rounded-card border border-gray-200 bg-white p-4 hover:border-primary-600 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-semibold">{hotel.name}</span>
                        <BookingStatusBadge status={booking.status} />
                      </div>
                      <span className="text-sm text-muted-500">
                        {stayDates(booking)} · {pluralize(booking.rooms.length, 'room')} ·{' '}
                        {pluralize(booking.guests, 'guest')}
                      </span>
                      {booking.bookingReference && (
                        <span className="text-xs text-muted-500">Reference {booking.bookingReference}</span>
                      )}
                    </div>
                    <span className="font-semibold">{formatMoney(booking.totalPrice, booking.currency)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <PageLinks
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            getHref={(target) => listHref(group, target)}
          />
        </>
      )}
    </div>
  );
}
