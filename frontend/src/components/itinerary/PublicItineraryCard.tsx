// PublicItineraryCard component: Habiba Karim (IT3, ITN-21)
import Link from 'next/link';
import { cityLabel, formatDateRange } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import { uniqueCityIds } from '@/lib/public-itineraries';
import type { PublicItinerarySummary } from '@/types/public-itinerary';

interface PublicItineraryCardProps {
  itinerary: PublicItinerarySummary;
  cityNames: Map<string, string>;
  countryNames: Map<string, string>;
}

const MAX_CITIES_SHOWN = 4;

export function PublicItineraryCard({ itinerary, cityNames, countryNames }: PublicItineraryCardProps) {
  const cityIds = uniqueCityIds(itinerary.days);
  const cities = cityIds.slice(0, MAX_CITIES_SHOWN).map((id) => cityLabel(cityNames, id));
  const hidden = cityIds.length - cities.length;
  const countries = itinerary.countryIds.map((id) => countryNames.get(id)).filter(Boolean);

  return (
    <article className="relative flex flex-col gap-2 rounded-card border border-gray-200 bg-white p-5 hover:border-primary-600">
      <h2 className="text-xl font-semibold wrap-break-word">
        {/* The link covers the whole card (see the ::after), so the card is one big target. */}
        <Link
          href={`/itineraries/public/${itinerary._id}`}
          className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          {itinerary.title}
        </Link>
      </h2>
      <p className="text-sm text-muted-500">
        By {itinerary.owner?.name ?? 'Unknown'} · {formatDateRange(itinerary)} · {pluralize(itinerary.dayCount, 'day')}
      </p>
      {countries.length > 0 && <p className="text-sm text-muted-500">{countries.join(', ')}</p>}
      {cities.length > 0 && (
        <p className="text-sm">
          {cities.join(' → ')}
          {hidden > 0 && ` + ${hidden} more`}
        </p>
      )}
      {itinerary.description && <p className="line-clamp-3 wrap-break-word">{itinerary.description}</p>}
    </article>
  );
}
