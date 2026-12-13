// Edit my post (BLG-04): Joumana Hozayen (BL2)
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostEditor } from '@/components/blog/PostEditor';
import { TextLink } from '@/components/ui/TextLink';
import { serverApi } from '@/lib/server-api';
import type { Post } from '@/types/blog';

export const metadata: Metadata = {
  title: 'Edit post',
  robots: { index: false },
};

// Dynamic SSR: the cookie is forwarded, so the author also gets their drafts.
export default async function EditPostPage({ params }: PageProps<'/blog/[id]/edit'>) {
  const { id } = await params;
  const returnTo = `/blog/${id}/edit`;
  const me = await serverApi<{ _id: string }>('/auth/me', returnTo);
  const post = await serverApi<Post>(`/posts/${encodeURIComponent(id)}`, returnTo);

  // Only the author edits a post. The backend checks this too (403 on PATCH).
  if (String(post.authorId) !== me._id) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <TextLink href="/blog/mine" className="w-fit">
        ← My posts
      </TextLink>
      <h1 className="text-3xl font-bold">Edit post</h1>
      <PostEditor post={post} />
    </div>
  );
}
