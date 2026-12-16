'use client';
// HT1: reuse the shared GEN-09 reporting form, only for signed-in viewers.
import { useAuth } from '@/components/auth/AuthProvider';
import { ReportButton } from '@/components/blog/ReportButton';

interface ReviewReportButtonProps {
  id: string;
  authorId?: string | null;
}

export function ReviewReportButton({ id, authorId }: ReviewReportButtonProps) {
  const { user } = useAuth();
  if (!user || user._id === authorId) return null;
  return <ReportButton key={user._id} target="reviews" id={id} label="Report review" />;
}
