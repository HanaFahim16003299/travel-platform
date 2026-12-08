// CommentItem component: Mohamed Hesham
import { AuthorLink } from '@/components/blog/AuthorLink';
import { formatDate } from '@/lib/format-date';
import type { BlogComment } from '@/types/blog';

interface CommentItemProps {
  comment: BlogComment;
}

export function CommentItem({ comment }: CommentItemProps) {
  return (
    <li className="flex flex-col gap-1 rounded-card border border-gray-200 p-4">
      <p className="text-sm text-muted-500">
        <AuthorLink author={comment.author} /> on{' '}
        <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
      </p>
      {/* Plain text: React escapes it, and pre-line keeps the author's line breaks. */}
      <p className="whitespace-pre-line wrap-break-word">{comment.content}</p>
    </li>
  );
}
