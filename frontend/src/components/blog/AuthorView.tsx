// AuthorView component: Mohamed Hesham
import { ItineraryCard } from '@/components/blog/ItineraryCard';
import { PostList } from '@/components/blog/PostList';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLinks } from '@/components/ui/PageLinks';
import { getAuthorName } from '@/lib/author-name';
import { getAuthorPage } from '@/lib/blog';
import { formatDate } from '@/lib/format-date';
import { orNotFound } from '@/lib/or-not-found';

interface AuthorViewProps {
  id: string;
  page: number;
}

// The page number is in the path, not the query string: reading searchParams would make
// the route dynamic and lose ISR.
function getAuthorHref(id: string, page: number): string {
  const base = `/authors/${encodeURIComponent(id)}`;
  return page > 1 ? `${base}/page/${page}` : base;
}

export async function AuthorView({ id, page }: AuthorViewProps) {
  const { author, posts, itineraries } = await orNotFound(getAuthorPage(id, page));
  const getHref = (target: number) => getAuthorHref(id, target);
  // One page number drives both lists, so one pager covers whichever is longer.
  const totalPages = Math.max(posts.meta.totalPages, itineraries.meta.totalPages);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold wrap-break-word">{getAuthorName(author)}</h1>
        <p className="text-muted-500">Joined {formatDate(author.joinedAt)}</p>
      </header>

      <section aria-labelledby="author-posts-heading" className="flex flex-col gap-4">
        <h2 id="author-posts-heading" className="text-2xl font-semibold">
          Posts
        </h2>
        {posts.meta.total > 0 && posts.data.length === 0 ? (
          <p className="text-muted-500">No more posts on this page.</p>
        ) : (
          <PostList
            posts={posts}
            getHref={getHref}
            emptyTitle="No posts yet"
            emptyMessage="This author has not published a post yet."
            showPager={false}
            headingLevel="h3"
          />
        )}
      </section>

      <section aria-labelledby="author-itineraries-heading" className="flex flex-col gap-4">
        <h2 id="author-itineraries-heading" className="text-2xl font-semibold">
          Public itineraries
        </h2>
        {itineraries.meta.total === 0 ? (
          <EmptyState title="No public itineraries" message="This author has not shared an itinerary yet." />
        ) : itineraries.data.length === 0 ? (
          <p className="text-muted-500">No more itineraries on this page.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {itineraries.data.map((itinerary) => (
              <li key={itinerary._id}>
                <ItineraryCard itinerary={itinerary} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <PageLinks page={page} totalPages={totalPages} getHref={getHref} />
    </div>
  );
}
