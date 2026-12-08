// PostList component: Mohamed Hesham
import { PostCard } from '@/components/blog/PostCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLinks } from '@/components/ui/PageLinks';
import { TextLink } from '@/components/ui/TextLink';
import type { Paginated } from '@/lib/api';
import type { PostSummary } from '@/types/blog';

interface PostListProps {
  posts: Paginated<PostSummary>;
  getHref: (page: number) => string;
  emptyTitle: string;
  emptyMessage: string;
  // The author page shows its own pager for two lists, so it turns this one off.
  showPager?: boolean;
  // The author page has an h2 above the list, so it passes 'h3'.
  headingLevel?: 'h2' | 'h3';
}

export function PostList({
  posts,
  getHref,
  emptyTitle,
  emptyMessage,
  showPager = true,
  headingLevel,
}: PostListProps) {
  const { data, meta } = posts;

  if (meta.total === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {data.length === 0 ? (
        // There are posts, but not on this page (for example ?page=999).
        <EmptyState title="This page is empty" message="There are no posts on this page.">
          <TextLink href={getHref(1)}>Go to the first page</TextLink>
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {data.map((post) => (
            <li key={post._id}>
              <PostCard post={post} headingLevel={headingLevel} />
            </li>
          ))}
        </ul>
      )}

      {showPager && <PageLinks page={meta.page} totalPages={meta.totalPages} getHref={getHref} />}
    </div>
  );
}
