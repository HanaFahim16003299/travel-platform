'use client';
// PostInteractions component: Mohamed Hesham (shell), Joumana Hozayen (BL2: like, comment, report)
// A Client Component inside the ISR post page: the page stays cached for everyone,
// and only this part knows who is logged in.
import { AdminHideButton } from '@/components/admin/AdminHideButton';
import { useAuth } from '@/components/auth/AuthProvider';
import { CommentForm } from '@/components/blog/CommentForm';
import { LikeButton } from '@/components/blog/LikeButton';
import { ReportButton } from '@/components/blog/ReportButton';

interface PostInteractionsProps {
  postId: string;
}

export function PostInteractions({ postId }: PostInteractionsProps) {
  const { user } = useAuth();

  return (
    <section aria-label="Like, comment or report" className="flex flex-col gap-4 border-t border-gray-200 pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <LikeButton postId={postId} />
        {user && <ReportButton target="posts" id={postId} label="Report post" />}
        <AdminHideButton type="post" id={postId} />
      </div>
      {user && <CommentForm postId={postId} />}
    </section>
  );
}
