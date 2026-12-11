// My itineraries loading page: Hana Fahim
import { Skeleton } from '@/components/ui/Skeleton';

export default function ItinerariesLoading() {
  return (
    <div role="status" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-10">
      <span className="sr-only">Loading your itineraries</span>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
  );
}
