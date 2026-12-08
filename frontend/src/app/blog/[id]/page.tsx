// Post page: Mohamed Hesham
import type { Metadata } from 'next';
import { AuthorLink } from '@/components/blog/AuthorLink';
import { CommentList } from '@/components/blog/CommentList';
import { PostImages } from '@/components/blog/PostImages';
import { PostInteractions } from '@/components/blog/PostInteractions';
import { TagList } from '@/components/blog/TagList';
import { TextLink } from '@/components/ui/TextLink';
import { getPost } from '@/lib/blog';
import { formatDate } from '@/lib/format-date';
import { orNotFound } from '@/lib/or-not-found';
import { pluralize } from '@/lib/pluralize';

// ISR: a built page is served from cache and rebuilt in the background at most every 60 s.
export const revalidate = 60;

// No post is built at build time (the build must work without a backend). Each post is
// rendered on its first visit and cached from then on.
export function generateStaticParams() {
  return [];
}

const DESCRIPTION_LENGTH = 160;

export async function generateMetadata({ params }: PageProps<'/blog/[id]'>): Promise<Metadata> {
  const post = await orNotFound(getPost((await params).id));
  const description = post.body.replace(/\s+/g, ' ').trim().slice(0, DESCRIPTION_LENGTH);
  const [firstImage] = post.images;

  return {
    title: post.title,
    description,
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      publishedTime: post.createdAt,
      ...(firstImage && { images: [{ url: firstImage.url, alt: `Photo from "${post.title}"` }] }),
    },
  };
}

export default async function PostPage({ params }: PageProps<'/blog/[id]'>) {
  const post = await orNotFound(getPost((await params).id));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
      <TextLink href="/blog" className="w-fit">
        ← All posts
      </TextLink>

      <article className="flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold wrap-break-word">{post.title}</h1>
          <p className="text-sm text-muted-500">
            By <AuthorLink author={post.author} /> on{' '}
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time> · {pluralize(post.likeCount, 'like')}
          </p>
        </header>

        <PostImages images={post.images} title={post.title} />

        {/* Plain text: React escapes it, and pre-line keeps the author's paragraphs. */}
        <div className="whitespace-pre-line wrap-break-word">{post.body}</div>

        <TagList tags={post.tags} />

        <PostInteractions postId={post._id} />
      </article>

      <section aria-labelledby="comments-heading" className="flex flex-col gap-4">
        <h2 id="comments-heading" className="text-2xl font-semibold">
          Comments
        </h2>
        <CommentList postId={post._id} />
      </section>
    </div>
  );
}
