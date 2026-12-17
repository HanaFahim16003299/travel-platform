import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLinks } from '@/components/ui/PageLinks';
import { searchHotels, validStay } from '@/lib/hotel-search';
import { firstValue, parsePage } from '@/lib/search-params';
import { formatMoney } from '@/lib/itinerary-format';
import { ApiError } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Search hotels',
  description: 'Find available hotels by destination, travel dates, price and guest rating.',
};
const keys = ['destination','startDate','endDate','guests','rooms','minPrice','maxPrice','minRating','sort','order'] as const;
export default async function HotelsPage({ searchParams }: PageProps<'/hotels'>) {
  const params = await searchParams;
  const values = Object.fromEntries(keys.map(k => [k, firstValue(params[k])])) as Record<typeof keys[number], string>;
  const query = new URLSearchParams();
  for (const k of keys) if (values[k]) query.set(k, values[k]);
  const page = parsePage(params.page);
  const submitted = keys.some(k => values[k]);
  let error = '';
  let results: Awaited<ReturnType<typeof searchHotels>> | undefined;
  if (submitted) {
    if (values.destination.length < 2 || values.destination.length > 100 || !validStay(values.startDate, values.endDate)) error = 'Enter a destination and valid future stay dates (check-out after check-in).';
    else {
      try { results = await searchHotels(new URLSearchParams([...query, ['page', String(page)]])); }
      catch (e) { error = e instanceof ApiError && e.status === 400 ? e.message : 'Hotel search is unavailable. Please try again.'; }
    }
  }
  const href = (target: number) => `/hotels?${new URLSearchParams([...query, ['page', String(target)]])}`;
  const stay = new URLSearchParams({startDate: values.startDate, endDate: values.endDate});
  return <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
    <h1 className="text-3xl font-bold">Find your hotel</h1>
    <form action="/hotels" method="get" className="grid gap-4 rounded-card border border-gray-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
      <Input label="Destination (city or country)" name="destination" required minLength={2} maxLength={100} defaultValue={values.destination}/>
      <Input label="Check-in" name="startDate" type="date" required min={new Date().toISOString().slice(0,10)} defaultValue={values.startDate}/>
      <Input label="Check-out" name="endDate" type="date" required defaultValue={values.endDate}/>
      <Input label="Guests" name="guests" type="number" min={1} required defaultValue={values.guests || '1'}/>
      <Input label="Rooms" name="rooms" type="number" min={1} required defaultValue={values.rooms || '1'}/>
      <Input label={`Minimum nightly price (${PLATFORM_CURRENCY})`} name="minPrice" type="number" min={0} step="0.01" defaultValue={values.minPrice}/>
      <Input label={`Maximum nightly price (${PLATFORM_CURRENCY})`} name="maxPrice" type="number" min={0} step="0.01" defaultValue={values.maxPrice}/>
      <Input label="Minimum guest rating" name="minRating" type="number" min={1} max={5} step="0.1" defaultValue={values.minRating}/>
      <label className="flex flex-col gap-1 text-sm">Sort by<select name="sort" defaultValue={values.sort || 'price'} className="h-10 rounded-card border border-gray-300"><option value="price">Price</option><option value="rating">Guest rating</option></select></label>
      <label className="flex flex-col gap-1 text-sm">Order<select name="order" defaultValue={values.order || 'asc'} className="h-10 rounded-card border border-gray-300"><option value="asc">Low to high</option><option value="desc">High to low</option></select></label>
      <button className="self-end rounded-card bg-primary-600 px-4 py-2 font-semibold text-white">Search hotels</button>
      <Link href="/hotels" className="self-end p-2 underline">Clear filters</Link>
    </form>
    {error && <p role="alert" className="rounded-card bg-red-50 p-4 text-danger-600">{error}</p>}
    {!submitted && <EmptyState title="Where are you going?" message="Choose a destination and dates to find available hotels."/>}
    {results && <><p>{results.meta.total} hotels found</p>{results.data.length === 0 && <EmptyState title="No hotels found" message="Try different dates, filters or a different destination."/>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{results.data.map(hotel => <article key={hotel.hotelId} className="overflow-hidden rounded-card border border-gray-200 bg-white">
        {hotel.images?.[0] && <HotelPhoto src={hotel.images[0]} name={hotel.name}/>}
        <div className="flex flex-col gap-2 p-4"><h2 className="text-xl font-semibold">{hotel.name}</h2><p>{hotel.address}</p><p>{hotel.starRating ? `${hotel.starRating}-star hotel · ` : ''}{hotel.reviewCount ? `${hotel.averageRating.toFixed(1)}/5 (${hotel.reviewCount} reviews)` : 'No reviews yet'}</p><p>{hotel.amenities?.join(' · ')}</p><p>{hotel.freeRooms} available rooms</p><p className="font-bold">From {formatMoney(hotel.minPricePerNight,PLATFORM_CURRENCY)} / night</p><Link className="text-primary-600 underline" href={`/hotels/${hotel.hotelId}?${stay}`}>View hotel details</Link></div>
      </article>)}</div><PageLinks page={page} totalPages={results.meta.totalPages} getHref={href}/></>}
  </main>;
}
import { HotelPhoto } from '@/components/hotels/HotelPhoto';
