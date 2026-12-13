// Flight details loading state: Mohamed Elhamy (FL1)
import { Skeleton } from '@/components/ui/Skeleton';

export default function FlightDetailsLoading() {
  return (
    <div role="status" className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10">
      <span className="sr-only">Loading flight details</span>
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
