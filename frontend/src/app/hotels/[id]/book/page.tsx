// Hotel booking page /hotels/[id]/book (HTL-16): Joumana Hozayen (HT2)
import type { Metadata } from 'next';
import { HotelBookingForm } from '@/components/hotels/HotelBookingForm';
import { serverApi } from '@/lib/server-api';
import type { HotelSummary } from '@/types/hotel-booking';

export const metadata: Metadata = {
  title: 'Book a hotel',
  robots: { index: false },
};

// Dynamic SSR. It reads the hotel API itself, so it does not wait for the hotel details page (HT1).
// serverApi sends a guest to /login first, and an unknown hotel to the 404 page.
export default async function BookHotelPage({ params }: PageProps<'/hotels/[id]/book'>) {
  const { id } = await params;
  const returnTo = `/hotels/${id}/book`;
  await serverApi('/auth/me', returnTo);
  const hotel = await serverApi<HotelSummary>(`/hotels/${encodeURIComponent(id)}`, returnTo);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">Book {hotel.name}</h1>
        <p className="text-muted-500">{hotel.address}</p>
      </header>
      <HotelBookingForm hotel={hotel} />
    </div>
  );
}
