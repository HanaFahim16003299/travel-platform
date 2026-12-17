'use client';
// HT1: reuse the shared GEN-09 reporting form, only for signed-in viewers.
// GEN-10: admins also get a direct Hide button (AdminHideButton renders only for admins).
import { AdminHideButton } from '@/components/admin/AdminHideButton';
import { useAuth } from '@/components/auth/AuthProvider';
import { ReportButton } from '@/components/blog/ReportButton';

interface ReviewReportButtonProps {
  id: string;
  authorId?: string | null;
}

export function ReviewReportButton({ id, authorId }: ReviewReportButtonProps) {
  const { user } = useAuth();
  if (!user || user._id === authorId) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ReportButton key={user._id} target="reviews" id={id} label="Report review" />
      <AdminHideButton type="review" id={id} />
    </div>
  );
}
