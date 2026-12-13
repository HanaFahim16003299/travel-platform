// Admin report review modal: Mohamed Elhamy (AD2)
'use client';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import type { ReportAction, ReportTargetType } from '@/types/admin-oversight';

interface ReportReviewModalProps {
  action: ReportAction | null;
  targetType: ReportTargetType | null;
  adminNote: string;
  loading: boolean;
  onAdminNoteChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

const actionLabels: Record<ReportAction, string> = {
  dismiss: 'Dismiss report',
  hide: 'Hide content',
  delete: 'Delete content',
};

function confirmationMessage(action: ReportAction, targetType: ReportTargetType): string {
  if (action === 'dismiss') {
    return 'Dismiss this report? The content will remain visible.';
  }
  if (action === 'hide') {
    return `Hide this ${targetType}? It will no longer be visible to users.`;
  }
  if (targetType === 'post') {
    return 'Delete this post? This removes the post and its comments.';
  }
  return `Delete this ${targetType}? This cannot be undone.`;
}

export function ReportReviewModal({
  action,
  targetType,
  adminNote,
  loading,
  onAdminNoteChange,
  onClose,
  onConfirm,
}: ReportReviewModalProps) {
  if (!action || !targetType) return null;

  return (
    <Modal
      open
      title={actionLabels[action]}
      onClose={() => {
        if (!loading) onClose();
      }}
      hideCloseButton
    >
      <p className="text-sm text-gray-700">{confirmationMessage(action, targetType)}</p>
      <div className="mt-4">
        <Input
          label="Admin note (optional)"
          value={adminNote}
          onChange={(event) => onAdminNoteChange(event.target.value)}
          maxLength={500}
          hint="Up to 500 characters."
        />
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant={action === 'dismiss' ? 'primary' : 'danger'}
          isLoading={loading}
          onClick={onConfirm}
        >
          {actionLabels[action]}
        </Button>
      </div>
    </Modal>
  );
}
