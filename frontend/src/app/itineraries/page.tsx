// My itineraries page: Hana Fahim
import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLinks } from '@/components/ui/PageLinks';
import { MyItineraryCard } from '@/components/itinerary/MyItineraryCard';
import type { Paginated } from '@/lib/api';
import { parsePage } from '@/lib/search-params';
import { serverApi } from '@/lib/server-api';
import type { Itinerary } from '@/types/itinerary';

export const metadata: Metadata = {
  title: 'My itineraries',
  // A private page: it should not appear in search results.
  robots: { index: false },
};

const PAGE_SIZE = 10;

const buttonClasses =
  'inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// Dynamic rendering: the list belongs to the logged-in user, so it is read on every request.
export default async function ItinerariesPage({ searchParams }: PageProps<'/itineraries'>) {
  const page = parsePage((await searchParams).page);
  const returnTo = page > 1 ? `/itineraries?page=${page}` : '/itineraries';
  const result = await serverApi<Paginated<Itinerary>>(`/itineraries?page=${page}&limit=${PAGE_SIZE}`, returnTo);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">My itineraries</h1>
        <Link href="/itineraries/new" className={buttonClasses}>
          New itinerary
        </Link>
      </div>

      {result.data.length === 0 ? (
        page > 1 ? (
          <EmptyState title="No itineraries on this page" message="This page is past your last itinerary.">
            <Link href="/itineraries" className={buttonClasses}>
              Back to the first page
            </Link>
          </EmptyState>
        ) : (
          <EmptyState
            title="No itineraries yet"
            message="Plan your first trip: pick your countries, a start date and fill in the days."
          >
            <Link href="/itineraries/new" className={buttonClasses}>
              Create an itinerary
            </Link>
          </EmptyState>
        )
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {result.data.map((itinerary) => (
              <li key={itinerary._id}>
                <MyItineraryCard itinerary={itinerary} />
              </li>
            ))}
          </ul>
          <PageLinks
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            getHref={(target) => (target > 1 ? `/itineraries?page=${target}` : '/itineraries')}
          />
        </>
      )}
    </div>
  );
}
