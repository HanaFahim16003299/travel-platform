// My posts page (BLG-03): Joumana Hozayen (BL2)
import type { Metadata } from 'next';
import Link from 'next/link';
import { MyPostRow } from '@/components/blog/MyPostRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLinks } from '@/components/ui/PageLinks';
import type { Paginated } from '@/lib/api';
import type { MyPostSummary } from '@/lib/blog-interactions';
import { parsePage } from '@/lib/search-params';
import { serverApi } from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'My posts',
  // A private page: it should not appear in search results.
  robots: { index: false },
};

const PAGE_SIZE = 10;

const buttonClasses =
  'inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// Dynamic SSR: the list belongs to the logged-in user, so it is read on every request.
// serverApi sends a guest to /login and back here afterwards.
export default async function MyPostsPage({ searchParams }: PageProps<'/blog/mine'>) {
  const page = parsePage((await searchParams).page);
  const returnTo = page > 1 ? `/blog/mine?page=${page}` : '/blog/mine';
  const result = await serverApi<Paginated<MyPostSummary>>(`/posts/mine?page=${page}&limit=${PAGE_SIZE}`, returnTo);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">My posts</h1>
        <Link href="/blog/new" className={buttonClasses}>
          Write a post
        </Link>
      </div>

      {result.data.length === 0 ? (
        page > 1 ? (
          <EmptyState title="No posts on this page" message="This page is past your last post.">
            <Link href="/blog/mine" className={buttonClasses}>
              Back to the first page
            </Link>
          </EmptyState>
        ) : (
          <EmptyState title="No posts yet" message="Share your first travel story with the community.">
            <Link href="/blog/new" className={buttonClasses}>
              Write your first post
            </Link>
          </EmptyState>
        )
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {result.data.map((post) => (
              <li key={post._id}>
                <MyPostRow post={post} />
              </li>
            ))}
          </ul>
          <PageLinks
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            getHref={(target) => (target > 1 ? `/blog/mine?page=${target}` : '/blog/mine')}
          />
        </>
      )}
    </div>
  );
}
