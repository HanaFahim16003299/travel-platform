// MyItineraryCard component: Hana Fahim
import Link from 'next/link';
import { VisibilityBadge } from '@/components/itinerary/VisibilityBadge';
import { formatDateRange } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import type { Itinerary } from '@/types/itinerary';

export function MyItineraryCard({ itinerary }: { itinerary: Itinerary }) {
  return (
    <article className="relative flex flex-col gap-2 rounded-card border border-gray-200 p-5 hover:border-primary-600">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-xl font-semibold wrap-break-word">
          {/* The link covers the whole card (see the ::after), so the card is one big target. */}
          <Link
            href={`/itineraries/${itinerary._id}`}
            className="after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            {itinerary.title}
          </Link>
        </h2>
        <VisibilityBadge visibility={itinerary.visibility} />
      </div>
      <p className="text-sm text-muted-500">
        {formatDateRange(itinerary)} · {pluralize(itinerary.dayCount, 'day')}
      </p>
      {itinerary.description && <p className="line-clamp-2 wrap-break-word">{itinerary.description}</p>}
    </article>
  );
}
