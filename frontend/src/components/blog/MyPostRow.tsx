'use client';
// One row of "My posts" with Edit and Delete (BLG-03, BLG-04): Joumana Hozayen (BL2)
import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TextLink } from '@/components/ui/TextLink';
import { deletePost, type MyPostSummary } from '@/lib/blog-interactions';
import { formatDate } from '@/lib/format-date';
import { pluralize } from '@/lib/pluralize';
import { useAction } from '@/lib/use-action';

const badgeClasses = 'rounded-full px-2 py-0.5 text-xs font-semibold';

export function MyPostRow({ post }: { post: MyPostSummary }) {
  const { run, pending } = useAction();
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function handleDelete() {
    // refresh (the default) reloads the list from the server afterwards.
    await run(() => deletePost(post._id), { success: 'Post deleted' });
    setConfirmOpen(false);
  }

  return (
    <div className="flex flex-col gap-3 rounded-card border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* A draft is private, so its title opens the editor instead of the public page. */}
          <TextLink
            href={post.status === 'published' ? `/blog/${post._id}` : `/blog/${post._id}/edit`}
            className="text-lg wrap-break-word"
          >
            {post.title}
          </TextLink>
          {post.status === 'draft' ? (
            <span className={`${badgeClasses} bg-gray-100 text-gray-700`}>Draft</span>
          ) : (
            <span className={`${badgeClasses} bg-primary-100 text-primary-700`}>Published</span>
          )}
          {post.hidden && <span className={`${badgeClasses} bg-red-50 text-danger-700`}>Hidden by a moderator</span>}
        </div>
        <p className="text-sm text-muted-500">
          {formatDate(post.createdAt)} · {pluralize(post.likeCount, 'like')} ·{' '}
          {pluralize(post.commentCount, 'comment')}
        </p>
      </div>

      <div className="flex gap-2">
        <Link
          href={`/blog/${post._id}/edit`}
          className="inline-flex h-8 items-center rounded-card border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Edit
        </Link>
        <Button size="small" variant="danger" onClick={() => setConfirmOpen(true)}>
          Delete
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        message={`"${post.title}" and its comments and likes will be removed. This cannot be undone.`}
        confirmLabel="Delete post"
        isLoading={pending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
