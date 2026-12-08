// Blog page: Mohamed Hesham
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { BlogSearchForm } from '@/components/blog/BlogSearchForm';
import { PostList } from '@/components/blog/PostList';
import { PostListSkeleton } from '@/components/blog/PostListSkeleton';
import { getPosts, MAX_KEYWORD_LENGTH, MAX_TAG_LENGTH } from '@/lib/blog';
import { firstValue, parsePage } from '@/lib/search-params';

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Read travel stories and tips from other travellers.',
};

// Keeps the filters in every page link.
function getBlogHref(keyword: string, tag: string, page: number): string {
  const query = new URLSearchParams();
  if (keyword) query.set('keyword', keyword);
  if (tag) query.set('tag', tag);
  if (page > 1) query.set('page', String(page));
  const text = query.toString();
  return text ? `/blog?${text}` : '/blog';
}

interface BlogResultsProps {
  keyword: string;
  tag: string;
  page: number;
}

// Fetches inside Suspense so the heading and search form show while the list loads.
async function BlogResults({ keyword, tag, page }: BlogResultsProps) {
  const posts = await getPosts({ page, keyword, tag });
  const isFiltered = keyword !== '' || tag !== '';

  return (
    <PostList
      posts={posts}
      getHref={(target) => getBlogHref(keyword, tag, target)}
      emptyTitle={isFiltered ? 'No results' : 'No posts yet'}
      emptyMessage={
        isFiltered
          ? 'No posts match your search. Try different words or clear the filters.'
          : 'Nobody has published a post yet. Check back soon.'
      }
    />
  );
}

// Dynamic rendering: the result depends on the query string, which is read on every request.
export default async function BlogPage({ searchParams }: PageProps<'/blog'>) {
  const params = await searchParams;
  // Clipped so a long value never reaches the backend, which would answer 400.
  const keyword = firstValue(params.keyword).slice(0, MAX_KEYWORD_LENGTH);
  const tag = firstValue(params.tag).slice(0, MAX_TAG_LENGTH);
  const page = parsePage(params.page);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <h1 className="text-3xl font-bold">Blog</h1>
      <BlogSearchForm keyword={keyword} tag={tag} />
      {/* The key restarts the fallback when the filters or the page change. */}
      <Suspense key={`${keyword}|${tag}|${page}`} fallback={<PostListSkeleton />}>
        <BlogResults keyword={keyword} tag={tag} page={page} />
      </Suspense>
    </div>
  );
}
