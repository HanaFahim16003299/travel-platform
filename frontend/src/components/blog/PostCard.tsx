// PostCard component: Mohamed Hesham
import { AuthorLink } from '@/components/blog/AuthorLink';
import { TextLink } from '@/components/ui/TextLink';
import { formatDate } from '@/lib/format-date';
import { pluralize } from '@/lib/pluralize';
import type { PostSummary } from '@/types/blog';

interface PostCardProps {
  post: PostSummary;
  // The author page already has an h2 above its list, so it passes 'h3'.
  headingLevel?: 'h2' | 'h3';
}

// The backend cuts the excerpt at 200 characters.
const EXCERPT_LENGTH = 200;

export function PostCard({ post, headingLevel: Heading = 'h2' }: PostCardProps) {
  // Only a full-length excerpt was cut, so only then does it get an ellipsis.
  const wasCut = post.excerpt.length >= EXCERPT_LENGTH;

  return (
    <article className="flex flex-col gap-2 rounded-card border border-gray-200 p-5">
      <Heading className="text-xl font-semibold wrap-break-word">
        <TextLink href={`/blog/${encodeURIComponent(post._id)}`}>{post.title}</TextLink>
      </Heading>

      <p className="text-sm text-muted-500">
        By <AuthorLink author={post.author} /> on <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
      </p>

      <p className="wrap-break-word">
        {post.excerpt}
        {wasCut && '…'}
      </p>

      <p className="text-sm text-muted-500">
        {pluralize(post.likeCount, 'like')} · {pluralize(post.commentCount, 'comment')}
      </p>
    </article>
  );
}
