// Write a new post (BLG-01): Joumana Hozayen (BL2)
import type { Metadata } from 'next';
import { PostEditor } from '@/components/blog/PostEditor';
import { TextLink } from '@/components/ui/TextLink';
import { serverApi } from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'Write a post',
  robots: { index: false },
};

// Dynamic SSR: asking "who am I?" on the server sends a guest to /login first.
export default async function NewPostPage() {
  await serverApi('/auth/me', '/blog/new');

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <TextLink href="/blog/mine" className="w-fit">
        ← My posts
      </TextLink>
      <h1 className="text-3xl font-bold">Write a post</h1>
      <PostEditor />
    </div>
  );
}
