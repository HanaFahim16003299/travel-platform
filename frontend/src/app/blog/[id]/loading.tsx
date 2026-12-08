// Post loading page: Mohamed Hesham
import { Skeleton } from '@/components/ui/Skeleton';

// Same shape as the post page, so the layout does not jump when the post arrives.
export default function PostLoading() {
  return (
    <div role="status" className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <span className="sr-only">Loading post</span>
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-9 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}
