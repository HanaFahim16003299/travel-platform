// Tag page: Mohamed Hesham
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostList } from '@/components/blog/PostList';
import { PostListSkeleton } from '@/components/blog/PostListSkeleton';
import { TextLink } from '@/components/ui/TextLink';
import { getPostsByTag, MAX_TAG_LENGTH } from '@/lib/blog';
import { parsePage } from '@/lib/search-params';

// Next gives the segment still URL-encoded. Returns null for a tag that cannot exist:
// broken encoding (%E0%A4%A), empty after trimming, or longer than the backend accepts.
// Trimmed and lowercased like the backend does, so " Egypt " finds the same posts as "egypt".
function decodeTag(raw: string): string | null {
  try {
    const tag = decodeURIComponent(raw).trim().toLowerCase();
    return tag.length > 0 && tag.length <= MAX_TAG_LENGTH ? tag : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps<'/blog/tags/[tag]'>): Promise<Metadata> {
  const tag = decodeTag((await params).tag);
  if (!tag) return { title: 'Page not found' };
  return {
    title: `Posts tagged "${tag}"`,
    description: `Travel posts tagged "${tag}".`,
  };
}

async function TagResults({ tag, page }: { tag: string; page: number }) {
  const posts = await getPostsByTag(tag, page);
  const base = `/blog/tags/${encodeURIComponent(tag)}`;

  return (
    <PostList
      posts={posts}
      getHref={(target) => (target > 1 ? `${base}?page=${target}` : base)}
      emptyTitle="No posts with this tag"
      emptyMessage="Nobody has published a post with this tag yet."
    />
  );
}

// Dynamic rendering, like the main list.
export default async function TagPage({ params, searchParams }: PageProps<'/blog/tags/[tag]'>) {
  const tag = decodeTag((await params).tag);
  // Checked before the list is fetched, so a bad tag never reaches the backend.
  if (!tag) notFound();
  const page = parsePage((await searchParams).page);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-col gap-2">
        <TextLink href="/blog" className="w-fit">
          ← All posts
        </TextLink>
        <h1 className="text-3xl font-bold wrap-break-word">Posts tagged &quot;{tag}&quot;</h1>
      </div>
      <Suspense key={`${tag}|${page}`} fallback={<PostListSkeleton />}>
        <TagResults tag={tag} page={page} />
      </Suspense>
    </div>
  );
}
