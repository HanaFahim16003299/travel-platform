// Itinerary loading page: Hana Fahim
import { Skeleton } from '@/components/ui/Skeleton';

export default function ItineraryLoading() {
  return (
    <div role="status" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
      <span className="sr-only">Loading itinerary</span>
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
