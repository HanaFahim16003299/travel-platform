'use client';
// Like button (BLG-06): Joumana Hozayen (BL2)
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { TextLink } from '@/components/ui/TextLink';
import { getPostForViewer, likePost, unlikePost } from '@/lib/blog-interactions';
import { pluralize } from '@/lib/pluralize';
import { useAction } from '@/lib/use-action';

interface LikeButtonProps {
  postId: string;
}

export function LikeButton({ postId }: LikeButtonProps) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const { run, pending } = useAction();
  // null until we know if this user liked the post.
  const [liked, setLiked] = useState<boolean | null>(null);
  const [likeCount, setLikeCount] = useState(0);

  // Once we know who is logged in, ask the backend if they already liked this post.
  useEffect(() => {
    if (!user) return;
    let isCurrent = true;
    getPostForViewer(postId).then(
      (post) => {
        if (!isCurrent) return;
        setLiked(post.likedByMe);
        setLikeCount(post.likeCount);
      },
      () => {
        // Could not check: show the button as "not liked". The backend still stops a second like.
        if (isCurrent) setLiked(false);
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [postId, user]);

  if (loading) return null;

  // Guests see a link instead of a button that would only fail.
  if (!user) {
    return (
      <p className="text-sm text-muted-500">
        <TextLink href={`/login?next=${encodeURIComponent(pathname)}`}>Log in</TextLink> to like, comment or
        report this post.
      </p>
    );
  }

  async function toggle() {
    // refresh: false, because the button already shows the new count.
    await run(
      async () => {
        const result = liked ? await unlikePost(postId) : await likePost(postId);
        setLiked(result.liked);
        setLikeCount(result.likeCount);
      },
      { refresh: false },
    );
  }

  return (
    <Button
      variant={liked ? 'primary' : 'secondary'}
      onClick={toggle}
      isLoading={pending}
      disabled={liked === null}
      aria-pressed={liked === true}
    >
      <span aria-hidden="true">{liked ? '♥' : '♡'}</span>
      {liked ? 'Liked' : 'Like'} · {pluralize(likeCount, 'like')}
    </Button>
  );
}
