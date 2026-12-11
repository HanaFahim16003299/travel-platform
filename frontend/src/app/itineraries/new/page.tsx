// New itinerary page: Hana Fahim
import type { Metadata } from 'next';
import { TextLink } from '@/components/ui/TextLink';
import { ItineraryForm } from '@/components/itinerary/ItineraryForm';
import { getAllCountries } from '@/lib/reference';
import { serverApi } from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'New itinerary',
  robots: { index: false },
};

export default async function NewItineraryPage() {
  // Only logged-in travellers can create itineraries: a guest is sent to the login page.
  await serverApi('/auth/me', '/itineraries/new');
  const countries = await getAllCountries();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <TextLink href="/itineraries" className="w-fit">
        ← My itineraries
      </TextLink>
      <h1 className="text-3xl font-bold">New itinerary</h1>
      <p className="text-muted-500">New itineraries are private. You can make one public later.</p>
      <ItineraryForm countries={countries} />
    </div>
  );
}
