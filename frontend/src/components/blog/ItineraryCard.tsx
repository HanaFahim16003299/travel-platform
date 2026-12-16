// ItineraryCard component: Mohamed Hesham
import Link from 'next/link';
import { formatDate } from '@/lib/format-date';
import { pluralize } from '@/lib/pluralize';
import type { ItinerarySummary } from '@/types/blog';

interface ItineraryCardProps {
  itinerary: ItinerarySummary;
}

// TODO(IT3): Hana Fahim owns the public itinerary page. Link the title to it once it exists.
export function ItineraryCard({ itinerary }: ItineraryCardProps) {
  const start = formatDate(itinerary.startDate);
  const dates = itinerary.endDate ? `${start} – ${formatDate(itinerary.endDate)}` : `From ${start}`;

  return (
    <article className="flex flex-col gap-2 rounded-card border border-gray-200 p-5">
      <h3 className="text-xl font-semibold wrap-break-word">
        <Link href={`/itineraries/public/${itinerary._id}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600">
          {itinerary.title}
        </Link>
      </h3>
      <p className="text-sm text-muted-500">
        {dates} · {pluralize(itinerary.dayCount, 'day')}
      </p>
      {itinerary.description && <p className="line-clamp-3 wrap-break-word">{itinerary.description}</p>}
    </article>
  );
}
