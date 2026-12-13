// Flight search loading state: Mohamed Elhamy (FL1)
import { Skeleton } from '@/components/ui/Skeleton';

export default function FlightsLoading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10" role="status">
      <span className="sr-only">Loading flights</span>
      <Skeleton className="h-10 w-40" />
      <div className="rounded-card border border-gray-200 p-5">
        <Skeleton className="h-10 w-full" />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="rounded-card border border-gray-200 p-5">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="mt-4 h-16 w-full" />
          <Skeleton className="mt-3 h-8 w-1/2" />
        </div>
      ))}
    </div>
  );
}
