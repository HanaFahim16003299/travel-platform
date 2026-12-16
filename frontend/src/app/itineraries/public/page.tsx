// Public itinerary search: Habiba Karim (IT3, ITN-20, ITN-21)
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicItineraryCard } from '@/components/itinerary/PublicItineraryCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { PageLinks } from '@/components/ui/PageLinks';
import { ApiError } from '@/lib/api';
import { cityNameMap } from '@/lib/itinerary-format';
import { PUBLIC_PAGE_SIZE, searchPublicItineraries } from '@/lib/public-itineraries';
import { getAllCities, getAllCountries } from '@/lib/reference';
import { firstValue, parsePage, parsePositiveInteger } from '@/lib/search-params';
import type { City, Country } from '@/types/itinerary';

export const metadata: Metadata = {
  title: 'Public itineraries',
  description: 'Browse trips planned by other travellers. Find one you like and copy it into your own itineraries.',
};

const selectClasses = 'h-10 w-full rounded-card border border-gray-300 bg-white px-3 text-gray-900';
const buttonClasses =
  'inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// The filters are optional: without them this page lists the newest public itineraries.
// Dynamic rendering: every search is different, so it is read on every request.
export default async function PublicItinerariesPage({ searchParams }: PageProps<'/itineraries/public'>) {
  const params = await searchParams;
  const q = firstValue(params.q);
  const countryId = firstValue(params.countryId);
  const cityId = firstValue(params.cityId);
  const minDaysText = firstValue(params.minDays);
  const maxDaysText = firstValue(params.maxDays);
  const page = parsePage(params.page);

  // Reference data only fills the dropdowns: if it fails, the search still works.
  const [countries, cities] = await Promise.all([
    getAllCountries().catch((): Country[] => []),
    getAllCities().catch((): City[] => []),
  ]);
  const cityNames = cityNameMap(cities);
  const countryNames = new Map(countries.map((country) => [country._id, country.name]));

  const minDays = minDaysText ? parsePositiveInteger(minDaysText) : undefined;
  const maxDays = maxDaysText ? parsePositiveInteger(maxDaysText) : undefined;
  let error = '';
  if (minDays === null || maxDays === null) error = 'Days must be a whole number of 1 or more.';
  else if (minDays && maxDays && minDays > maxDays) error = 'The minimum number of days cannot be more than the maximum.';
  else if (q.length > 100) error = 'Keep the search words to 100 characters or fewer.';

  const query = new URLSearchParams();
  if (q) query.set('q', q);
  if (countryId) query.set('countryId', countryId);
  if (cityId) query.set('cityId', cityId);
  if (minDays) query.set('minDays', String(minDays));
  if (maxDays) query.set('maxDays', String(maxDays));

  let results: Awaited<ReturnType<typeof searchPublicItineraries>> | undefined;
  if (!error) {
    try {
      results = await searchPublicItineraries(
        new URLSearchParams([...query, ['page', String(page)], ['limit', String(PUBLIC_PAGE_SIZE)]]),
      );
    } catch (caught) {
      error =
        caught instanceof ApiError && caught.status === 400
          ? caught.message
          : 'We could not load public itineraries. Please try again.';
    }
  }

  const hasFilters = query.size > 0;
  const href = (target: number) => {
    const next = new URLSearchParams(query);
    if (target > 1) next.set('page', String(target));
    const text = next.toString();
    return text ? `/itineraries/public?${text}` : '/itineraries/public';
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="text-3xl font-bold">Public itineraries</h1>
        <p className="mt-1 text-muted-500">Trips planned by other travellers. Open one to read it or copy it.</p>
      </div>

      <form
        action="/itineraries/public"
        method="get"
        className="grid gap-4 rounded-card border border-gray-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Input label="Search" name="q" maxLength={100} defaultValue={q} hint="Title, country or city" />
        <label className="flex flex-col gap-1 text-sm font-medium">
          Country
          <select name="countryId" defaultValue={countryId} className={selectClasses}>
            <option value="">Any country</option>
            {countries.map((country) => (
              <option key={country._id} value={country._id}>
                {country.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          City
          <select name="cityId" defaultValue={cityId} className={selectClasses}>
            <option value="">Any city</option>
            {cities.map((city) => (
              <option key={city._id} value={city._id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>
        <Input label="Minimum days" name="minDays" type="number" min={1} defaultValue={minDaysText} />
        <Input label="Maximum days" name="maxDays" type="number" min={1} defaultValue={maxDaysText} />
        <div className="flex items-end gap-3">
          <button className={buttonClasses}>Search</button>
          {hasFilters && (
            <Link href="/itineraries/public" className="p-2 underline">
              Clear filters
            </Link>
          )}
        </div>
      </form>

      {error && (
        <p role="alert" className="rounded-card bg-red-50 p-4 text-danger-600">
          {error}
        </p>
      )}

      {results &&
        (results.data.length === 0 ? (
          page > 1 ? (
            <EmptyState title="No itineraries on this page" message="This page is past the last result.">
              <Link href={href(1)} className={buttonClasses}>
                Back to the first page
              </Link>
            </EmptyState>
          ) : (
            <EmptyState
              title={hasFilters ? 'No itineraries match your search' : 'No public itineraries yet'}
              message={
                hasFilters
                  ? 'Try fewer filters or different words.'
                  : 'Be the first: make one of your itineraries public.'
              }
            />
          )
        ) : (
          <>
            <p className="text-sm text-muted-500">{results.meta.total} itineraries found</p>
            <ul className="flex flex-col gap-4">
              {results.data.map((itinerary) => (
                <li key={itinerary._id}>
                  <PublicItineraryCard itinerary={itinerary} cityNames={cityNames} countryNames={countryNames} />
                </li>
              ))}
            </ul>
            <PageLinks page={results.meta.page} totalPages={results.meta.totalPages} getHref={href} />
          </>
        ))}
    </div>
  );
}
