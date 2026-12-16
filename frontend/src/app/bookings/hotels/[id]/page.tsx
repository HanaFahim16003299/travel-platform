// One hotel booking: details, pay, cancel and review (HTL-20, HTL-21, HTL-23): Joumana Hozayen (HT2)
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookingStatusBadge } from '@/components/hotels/BookingStatusBadge';
import { CancelBookingButton } from '@/components/hotels/CancelBookingButton';
import { ReviewSection } from '@/components/hotels/ReviewSection';
import { TextLink } from '@/components/ui/TextLink';
import { formatDate } from '@/lib/format-date';
import { bookingHotel, CHECKOUT_READY, checkoutHref, isBeforeCheckIn, stayDates } from '@/lib/hotel-bookings';
import { formatMoney } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import { serverApi } from '@/lib/server-api';
import type { HotelBooking, HotelReview, HotelReviewsPage } from '@/types/hotel-booking';

export const metadata: Metadata = {
  title: 'Hotel booking',
  robots: { index: false },
};

const payClasses =
  'inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white hover:bg-primary-700';

// The backend has no "my review of this booking" endpoint, so we look for my review
// among the hotel's reviews (the cookie is forwarded, so a hidden review of mine is included).
async function findMyReview(hotelId: string, myId: string, returnTo: string): Promise<HotelReview | null> {
  if (!hotelId) return null;
  try {
    const page = await serverApi<HotelReviewsPage>(`/hotels/${hotelId}/reviews?limit=100`, returnTo);
    return (
      page.data.find((review) => typeof review.userId === 'object' && review.userId?._id === myId) ?? null
    );
  } catch {
    return null;
  }
}

// Dynamic SSR: private booking data, read fresh on every request. serverApi shows the 404
// page for someone else's booking (the backend only returns the owner's bookings).
export default async function HotelBookingPage({ params }: PageProps<'/bookings/hotels/[id]'>) {
  const { id } = await params;
  const returnTo = `/bookings/hotels/${id}`;
  const me = await serverApi<{ _id: string }>('/auth/me', returnTo);
  const booking = await serverApi<HotelBooking>(`/hotel-bookings/${encodeURIComponent(id)}`, returnTo);
  const hotel = bookingHotel(booking);

  const canCancel = booking.status === 'Confirmed' && isBeforeCheckIn(booking);
  const canReview = booking.status === 'Completed';
  const myReview = canReview ? await findMyReview(hotel._id, me._id, returnTo) : null;
  const tiers = [...(booking.policies?.cancellationTiers ?? [])].sort(
    (a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn,
  );

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <TextLink href="/bookings/hotels" className="w-fit">
        ← My hotel bookings
      </TextLink>

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{hotel.name}</h1>
          <BookingStatusBadge status={booking.status} />
        </div>
        {hotel.address && <p className="text-muted-500">{hotel.address}</p>}
        {booking.bookingReference && <p className="text-sm">Reference: <strong>{booking.bookingReference}</strong></p>}
      </header>

      {booking.status === 'Pending Payment' && (
        <section className="flex flex-col gap-3 rounded-card border border-yellow-300 bg-yellow-50 p-4">
          <p className="font-medium">Your rooms are held but not booked yet. Pay to confirm.</p>
          {booking.expiresAt && (
            <p className="text-sm">The hold ends on {formatDate(booking.expiresAt)} at {new Date(booking.expiresAt).toISOString().slice(11, 16)} UTC.</p>
          )}
          {CHECKOUT_READY ? (
            <Link href={checkoutHref(booking._id)} className={`${payClasses} w-fit`}>
              Pay {formatMoney(booking.totalPrice, booking.currency)}
            </Link>
          ) : (
            <p className="text-sm text-muted-500">Payment opens here once the checkout page is ready.</p>
          )}
        </section>
      )}

      <section className="flex flex-col gap-2 rounded-card border border-gray-200 bg-white p-4">
        <h2 className="text-xl font-semibold">Your stay</h2>
        <p>
          {stayDates(booking)} · {pluralize(booking.nights, 'night')} · {pluralize(booking.guests, 'guest')}
        </p>
        <ul className="flex flex-col gap-1">
          {booking.rooms.map((room) => (
            <li key={room.roomId} className="flex justify-between gap-3 text-sm">
              <span>
                {room.roomName} · {pluralize(room.adults, 'adult')}
                {room.childrenAges.length > 0 &&
                  ` · ${pluralize(room.childrenAges.length, 'child')} (age ${room.childrenAges.join(', ')})`}
              </span>
              <span>{formatMoney(room.pricePerNight, booking.currency)} / night</span>
            </li>
          ))}
        </ul>
        <p className="border-t border-gray-200 pt-2 text-lg font-bold">
          Total {formatMoney(booking.totalPrice, booking.currency)}
        </p>
      </section>

      {tiers.length > 0 && (
        <section className="flex flex-col gap-1 text-sm">
          <h2 className="text-xl font-semibold">Cancellation policy</h2>
          <ul className="list-disc pl-5 text-muted-500">
            {tiers.map((tier) => (
              <li key={tier.daysBeforeCheckIn}>
                {tier.refundPercent}% back if cancelled {pluralize(tier.daysBeforeCheckIn, 'day')} or more before check-in
              </li>
            ))}
          </ul>
        </section>
      )}

      {booking.status === 'Cancelled' && (
        <section className="rounded-card border border-gray-200 bg-white p-4 text-sm">
          <p>
            Cancelled{booking.cancelledAt ? ` on ${formatDate(booking.cancelledAt)}` : ''}. Refund:{' '}
            {formatMoney(booking.refundAmount ?? 0, booking.currency)} ({booking.refundPercent ?? 0}%) —{' '}
            {booking.refundStatus ?? 'Not Required'}
          </p>
          {booking.refundId && (
  <TextLink href={'/refunds/' + booking.refundId}>
    View refund details
  </TextLink>
)}
        </section>
      )}

      {canCancel && (
        <div>
          <CancelBookingButton bookingId={booking._id} />
        </div>
      )}

      {canReview && (
        <section className="flex flex-col gap-3 rounded-card border border-gray-200 bg-white p-4">
          <h2 className="text-xl font-semibold">Your review</h2>
          <ReviewSection bookingId={booking._id} review={myReview} />
        </section>
      )}
    </div>
  );
}
