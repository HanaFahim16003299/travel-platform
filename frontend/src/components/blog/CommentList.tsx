'use client';
// CommentList component: Mohamed Hesham
import { useEffect, useState } from 'react';
import { CommentItem } from '@/components/blog/CommentItem';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Paginated } from '@/lib/api';
import { getComments } from '@/lib/blog';
import type { BlogComment } from '@/types/blog';

interface CommentListProps {
  postId: string;
}

// The answer to one request. The key says which request it belongs to.
interface Result {
  key: string;
  // null means the request failed.
  comments: Paginated<BlogComment> | null;
}

export function CommentList({ postId }: CommentListProps) {
  const [page, setPage] = useState(1);
  // Bumped by "Try again" so the same page is requested once more.
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  const requestKey = `${postId}|${page}|${attempt}`;

  useEffect(() => {
    // Set to false on cleanup, so the answer of an outdated request (fast clicks,
    // unmount) is ignored instead of overwriting a newer one.
    let isCurrent = true;
    getComments(postId, page).then(
      (comments) => {
        if (isCurrent) setResult({ key: requestKey, comments });
      },
      () => {
        if (isCurrent) setResult({ key: requestKey, comments: null });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [postId, page, requestKey]);

  // Loading is derived: no answer yet for the request that is current.
  if (result?.key !== requestKey) {
    return (
      <div role="status" className="flex flex-col gap-3">
        <span className="sr-only">Loading comments</span>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (!result.comments) {
    return (
      <EmptyState title="Could not load comments" message="Something went wrong while loading the comments.">
        <Button onClick={() => setAttempt((value) => value + 1)}>Try again</Button>
      </EmptyState>
    );
  }

  const { data, meta } = result.comments;

  if (meta.total === 0) {
    return <EmptyState title="No comments yet" message="Nobody has commented on this post yet." />;
  }

  return (
    <div className="flex flex-col gap-4">
      {data.length === 0 ? (
        <p className="text-muted-500">There are no comments on this page.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {data.map((comment) => (
            <CommentItem key={comment._id} comment={comment} />
          ))}
        </ol>
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          {/* A page past the end steps back to the last real page. */}
          <Button
            variant="secondary"
            disabled={page <= 1}
            onClick={() => setPage(Math.min(page - 1, meta.totalPages))}
          >
            Previous
          </Button>
          <p className="text-sm text-muted-500">
            Page {page} of {meta.totalPages}
          </p>
          <Button variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
