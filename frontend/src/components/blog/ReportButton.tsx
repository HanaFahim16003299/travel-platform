'use client';
// Report button and form (GEN-09): Joumana Hozayen (BL2)
// HT1 integration: also handles hotel reviews through the same GEN-09 flow.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ApiError } from '@/lib/api';
import { MAX_REPORT_REASON_LENGTH, reportContent, type ReportTarget } from '@/lib/blog-interactions';
import { useAction } from '@/lib/use-action';

interface ReportButtonProps {
  target: ReportTarget;
  id: string;
  label?: string;
}

export function ReportButton({ target, id, label = 'Report' }: ReportButtonProps) {
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [reported, setReported] = useState(false);

  function close() {
    setOpen(false);
    setFieldError(undefined);
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = reason.trim();
    if (!text) {
      setFieldError('Tell us what is wrong with this content.');
      return;
    }
    setFieldError(undefined);
    setServerError(null);

    const ok = await run(
      async () => {
        try {
          await reportContent(target, id, text);
        } catch (error) {
          // 409: this user already reported it. That is fine, so treat it as done.
          if (error instanceof ApiError && error.status === 409) return;
          throw error;
        }
      },
      { success: 'Thank you. An administrator will review it.', onError: setServerError, refresh: false },
    );
    if (ok) {
      setReported(true);
      setReason('');
      close();
    }
  }

  if (reported) {
    return <p className="text-sm text-muted-500">Reported</p>;
  }

  return (
    <>
      <Button variant="ghost" size="small" onClick={() => setOpen(true)}>
        {label}
      </Button>

      <Modal
        open={open}
        title={target === 'posts' ? 'Report this post' : target === 'reviews' ? 'Report this review' : 'Report this comment'}
        onClose={close}
        hideCloseButton
      >
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <TextAreaField
            label="Reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={MAX_REPORT_REASON_LENGTH}
            error={fieldError}
            hint={`${reason.length} / ${MAX_REPORT_REASON_LENGTH}`}
          />
          <FormError message={serverError} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={pending}>
              Send report
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
