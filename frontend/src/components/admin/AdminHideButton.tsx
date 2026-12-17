'use client';
// Direct hide for admins (GEN-10, AD2): Mohamed Elhamy (AD2), finished by Mohamed Hesham
//
// Public pages (post, comment, hotel review, public itinerary) are cached for everyone,
// so they cannot know who is looking. This client component asks the session and only
// renders for an admin. It calls PATCH /api/admin/content/:type/:id/hide, which hides
// the content without needing a report, writes the audit log and notifies the author.
import { useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { hideContent } from '@/lib/admin-oversight';
import { useAction } from '@/lib/use-action';
import type { ReportTargetType } from '@/types/admin-oversight';

const typeLabels: Record<ReportTargetType, string> = {
  post: 'post',
  comment: 'comment',
  review: 'review',
  itinerary: 'itinerary',
};

interface AdminHideButtonProps {
  type: ReportTargetType;
  id: string;
}

export function AdminHideButton({ type, id }: AdminHideButtonProps) {
  const { user } = useAuth();
  const { run, pending } = useAction();
  const [confirming, setConfirming] = useState(false);
  const [hidden, setHidden] = useState(false);

  if (user?.role !== 'admin') return null;
  if (hidden) return <p className="text-sm font-medium text-muted-500">Hidden by admin</p>;

  const label = typeLabels[type];

  async function confirmHide() {
    const ok = await run(() => hideContent(type, id), {
      success: `The ${label} is now hidden.`,
    });
    setConfirming(false);
    if (ok) setHidden(true);
  }

  return (
    <>
      <Button variant="ghost" size="small" onClick={() => setConfirming(true)}>
        Hide {label}
      </Button>
      <ConfirmDialog
        open={confirming}
        title={`Hide this ${label}?`}
        message="It will no longer be shown to the public. The author is notified and the action is saved in the audit log."
        confirmLabel="Hide"
        isLoading={pending}
        onConfirm={() => void confirmHide()}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
