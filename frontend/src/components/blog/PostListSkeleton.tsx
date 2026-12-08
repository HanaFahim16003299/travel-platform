// PostListSkeleton component: Mohamed Hesham
import { Skeleton } from '@/components/ui/Skeleton';

const CARD_COUNT = 3;

// Shown while a post list loads. The grey blocks are hidden from screen readers,
// so the status text is what they hear.
export function PostListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading posts</span>
      {Array.from({ length: CARD_COUNT }, (_, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-card border border-gray-200 p-5">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      ))}
    </div>
  );
}
