// Public itinerary page: Habiba Karim (IT3, ITN-21)
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicBudget } from '@/components/itinerary/PublicBudget';
import { PublicDays } from '@/components/itinerary/PublicDays';
import { PublicItineraryActions } from '@/components/itinerary/PublicItineraryActions';
import { TextLink } from '@/components/ui/TextLink';
import { cityLabel, cityNameMap, formatDateRange } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import { describeTrip, getPublicItinerary, uniqueCityIds } from '@/lib/public-itineraries';
import { getAllCities, getAllCountries } from '@/lib/reference';
import type { City, Country } from '@/types/itinerary';

// ISR: built on the first visit, then reused for everyone and rebuilt in the background
// at most every few minutes. Nothing here depends on who is looking: the buttons that do
// (copy, report) live in a client component.
export const revalidate = 300; // must be a plain number, Next cannot read an imported constant here

const MAX_DESCRIPTION_LENGTH = 160;

export async function generateMetadata({ params }: PageProps<'/itineraries/public/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const itinerary = await getPublicItinerary(id);
  if (!itinerary) return { title: 'Itinerary not found', robots: { index: false } };

  const cities = await getAllCities().catch((): City[] => []);
  const names = cityNameMap(cities);
  const cityList = uniqueCityIds(itinerary.days).map((cityId) => cityLabel(names, cityId));
  const text = itinerary.description?.trim() || describeTrip(itinerary, cityList);
  const description = text.length > MAX_DESCRIPTION_LENGTH ? `${text.slice(0, MAX_DESCRIPTION_LENGTH - 1)}…` : text;

  return {
    title: itinerary.title,
    description,
    openGraph: {
      title: itinerary.title,
      description,
      type: 'article',
      publishedTime: itinerary.publishedAt,
      authors: itinerary.owner?.name ? [itinerary.owner.name] : undefined,
    },
    twitter: { card: 'summary', title: itinerary.title, description },
  };
}

export default async function PublicItineraryPage({ params }: PageProps<'/itineraries/public/[id]'>) {
  const { id } = await params;
  const itinerary = await getPublicItinerary(id);
  if (!itinerary) notFound();

  const [cities, countries] = await Promise.all([
    getAllCities().catch((): City[] => []),
    getAllCountries().catch((): Country[] => []),
  ]);
  const cityNames = cityNameMap(cities);
  const countryList = countries.filter((country) => itinerary.countryIds.includes(country._id));

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-10">
      <TextLink href="/itineraries/public" className="w-fit">
        ← Public itineraries
      </TextLink>

      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold wrap-break-word">{itinerary.title}</h1>
        <p className="text-muted-500">
          By{' '}
          {itinerary.owner ? (
            <Link href={`/authors/${itinerary.owner.id}`} className="font-medium text-primary-600 hover:underline">
              {itinerary.owner.name}
            </Link>
          ) : (
            'Unknown'
          )}{' '}
          · {formatDateRange(itinerary)} · {pluralize(itinerary.dayCount, 'day')}
          {countryList.length > 0 && ` · ${countryList.map((country) => country.name).join(', ')}`}
        </p>
        {itinerary.clonedFrom && (
          <p className="text-sm text-muted-500">
            Copied from “{itinerary.clonedFrom.title}” by {itinerary.clonedFrom.ownerName}
          </p>
        )}
        {itinerary.description && <p className="whitespace-pre-line wrap-break-word">{itinerary.description}</p>}
        <PublicItineraryActions itineraryId={itinerary._id} startDate={itinerary.startDate} ownerId={itinerary.ownerId} />
      </header>

      {itinerary.cityGroups.length > 0 && (
        <section aria-labelledby="public-cities-heading" className="flex flex-col gap-3">
          <h2 id="public-cities-heading" className="text-xl font-semibold">
            Cities
          </h2>
          <ol className="flex flex-wrap gap-2">
            {itinerary.cityGroups.map((group) => (
              <li
                key={`${group.cityId}-${group.fromDay}`}
                className="rounded-card border border-gray-200 px-3 py-2 text-sm"
              >
                <span className="font-semibold">{cityLabel(cityNames, group.cityId)}</span>
                <span className="text-muted-500">
                  {' '}
                  · {group.fromDay === group.toDay ? `Day ${group.fromDay}` : `Days ${group.fromDay}–${group.toDay}`}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <PublicBudget entries={itinerary.budgetEntries} transports={itinerary.transportCosts} />
      <PublicDays days={itinerary.days} activities={itinerary.activities} cityNames={cityNames} />
    </div>
  );
}
