import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Input } from '@/components/ui/Input';
import { PageLinks } from '@/components/ui/PageLinks';
import { EmptyState } from '@/components/ui/EmptyState';
import { HotelPhoto } from '@/components/hotels/HotelPhoto';
import { ReviewReportButton } from '@/components/hotels/ReviewReportButton';
import { hotelBookingHref, hotelDetails, validStay } from '@/lib/hotel-search';
import { orNotFound } from '@/lib/or-not-found';
import { getHotelReviews } from '@/lib/hotel-bookings';
import { firstValue, parsePage } from '@/lib/search-params';
import { formatMoney } from '@/lib/itinerary-format';
import { ApiError } from '@/lib/api';
// HT1: the metadata describes the selected hotel, independent of stay dates.
export async function generateMetadata({ params }: PageProps<'/hotels/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const hotel = await orNotFound(hotelDetails(id, new URLSearchParams()));
  const description = hotel.description?.replace(/\s+/g, ' ').trim().slice(0, 160)
    || `Explore rooms, amenities and guest reviews at ${hotel.name}, ${hotel.address}.`;
  return {
    title: hotel.name,
    description,
    openGraph: { title: hotel.name, description },
  };
}

export default async function HotelPage({params,searchParams}: PageProps<'/hotels/[id]'>) {
  const {id} = await params;
  const p = await searchParams;
  const start = firstValue(p.startDate), end = firstValue(p.endDate);
  const ready = validStay(start,end);
  const roomPage = parsePage(p.roomPage), reviewPage = parsePage(p.reviewPage);
  const stay = new URLSearchParams();
  if (ready) { stay.set('startDate',start); stay.set('endDate',end); }
  const query = new URLSearchParams(stay); query.set('page',String(roomPage));
  const hotel = await hotelDetails(id,query).catch(e => { if(e instanceof ApiError && (e.status===404 || e.status===400 && !ready)) notFound(); throw e; });
  const reviews = await getHotelReviews(id,reviewPage).catch(() => null);
  const href = (r:number,v:number) => `/hotels/${id}?${new URLSearchParams([...stay,['roomPage',String(r)],['reviewPage',String(v)]])}`;
  return <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
    <Link href="/hotels" className="text-primary-600 underline">Back to hotel search</Link>
    <header><h1 className="text-3xl font-bold">{hotel.name}</h1><p>{hotel.address}</p><p>{hotel.starRating ? `${hotel.starRating}-star hotel · ` : ''}{hotel.reviewCount ? `${hotel.averageRating.toFixed(1)}/5 (${hotel.reviewCount} reviews)` : 'No reviews yet'}</p></header>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{hotel.images?.map((src,i)=><HotelPhoto key={i} src={src} name={`${hotel.name} photo ${i+1}`}/>)}</div>
    <section><h2 className="text-xl font-bold">About this hotel</h2><p className="whitespace-pre-line">{hotel.description}</p><h3 className="mt-3 font-semibold">Amenities</h3><p>{hotel.amenities?.join(' · ') || 'No amenities listed'}</p></section>
    <section><h2 className="text-xl font-bold">Policies</h2><p>Check-in: {hotel.checkInTime} · Check-out: {hotel.checkOutTime}</p>{hotel.policies?.houseRules?.map((rule,i)=><p key={i}>{rule}</p>)}<h3 className="mt-2 font-semibold">Cancellation policy</h3>{hotel.policies?.cancellationTiers?.length ? hotel.policies.cancellationTiers.map(t=><p key={t.daysBeforeCheckIn}>{t.daysBeforeCheckIn} days before check-in: {t.refundPercent}% refund</p>) : <p>No cancellation tiers listed.</p>}</section>
    <section className="flex flex-col gap-3"><h2 className="text-xl font-bold">Available rooms</h2><form method="get" className="flex flex-wrap items-end gap-3"><Input label="Check-in" name="startDate" type="date" required min={new Date().toISOString().slice(0,10)} defaultValue={start}/><Input label="Check-out" name="endDate" type="date" required defaultValue={end}/><button className="rounded-card bg-primary-600 px-4 py-2 text-white">Check availability</button></form>
      {!ready && <p role={start || end ? 'alert' : undefined}>{start || end ? 'Choose valid dates with check-out after check-in.' : 'Select dates to see free rooms and prices.'}</p>}
      {hotel.availableRooms && <>{hotel.availableRooms.data.length === 0 && <EmptyState title="No rooms available" message="Try another date range."/>}{hotel.availableRooms.data.map(room=><article key={room.roomId} className="rounded-card border border-gray-200 p-4"><h3 className="font-bold">{room.name} — {room.type}</h3><p>{room.beds} beds · {room.maxAdults} adults · {room.maxChildren} children</p><p>{room.amenities?.join(' · ')}</p><p>{formatMoney(room.pricePerNight,PLATFORM_CURRENCY)} / night · {formatMoney(room.totalPrice,PLATFORM_CURRENCY)} total</p></article>)}<PageLinks page={roomPage} totalPages={hotel.availableRooms.meta.totalPages} getHref={n=>href(n,reviewPage)}/></>}
      {(!ready || (hotel.availableRooms?.meta.total ?? 0)>0) && <Link href={hotelBookingHref(id, start, end)} className="self-start rounded-card bg-primary-600 px-4 py-2 text-white">Book this hotel</Link>}
    </section>
    <section className="flex flex-col gap-3"><h2 className="text-xl font-bold">Guest reviews</h2>{!reviews ? <p role="alert">Reviews could not be loaded.</p> : <>{reviews.data.length===0 && <EmptyState title="No reviews" message="There are no reviews on this page."/>}{reviews.data.map(r=><article key={r._id} className="rounded-card border border-gray-200 p-4"><p className="font-semibold">{typeof r.userId==='object' && r.userId ? [r.userId.firstName,r.userId.lastName].filter(Boolean).join(' ') || 'Guest' : 'Guest'} · {r.rating}/5</p><p className="whitespace-pre-line">{r.comment}</p>
          <ReviewReportButton id={r._id} authorId={typeof r.userId === 'object' ? r.userId?._id : r.userId}/>
        </article>)}<PageLinks page={reviewPage} totalPages={reviews.meta.totalPages} getHref={n=>href(roomPage,n)}/></>}</section>
  </main>;
}
