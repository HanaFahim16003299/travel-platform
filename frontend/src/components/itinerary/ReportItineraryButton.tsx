'use client';
// Report a public itinerary (GEN-09): Habiba Karim (IT3)
// Same behaviour as Joumana's ReportButton for posts, for POST /itineraries/:id/report.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { api, ApiError } from '@/lib/api';
import { MAX_REPORT_REASON_LENGTH } from '@/lib/blog-interactions';
import { useAction } from '@/lib/use-action';

export function ReportItineraryButton({ itineraryId }: { itineraryId: string }) {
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
      setFieldError('Tell us what is wrong with this itinerary.');
      return;
    }
    setFieldError(undefined);
    setServerError(null);

    const ok = await run(
      async () => {
        try {
          await api(`/itineraries/${encodeURIComponent(itineraryId)}/report`, { method: 'POST', json: { reason: text } });
        } catch (error) {
          // 409: this person already reported it. That is fine, so treat it as done.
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

  if (reported) return <p className="text-sm text-muted-500">Reported</p>;

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Report
      </Button>

      <Modal open={open} title="Report this itinerary" onClose={close} hideCloseButton>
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
