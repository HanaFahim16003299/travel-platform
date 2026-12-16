'use client';
// Clone a public itinerary into my own private copy: Habiba Karim (IT3, ITN-21)
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { FormError } from '@/components/itinerary/fields';
import { api } from '@/lib/api';
import { toDateInput } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';

interface CloneItineraryButtonProps {
  itineraryId: string;
  startDate: string;
}

const MAX_TITLE_LENGTH = 100; // the backend allows at most 100 characters (ITN-01)
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function CloneItineraryButton({ itineraryId, startDate }: CloneItineraryButtonProps) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toDateInput(startDate));
  const [titleError, setTitleError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setTitleError(undefined);
    setDateError(undefined);
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const badTitle = cleanTitle.length > MAX_TITLE_LENGTH ? `Use ${MAX_TITLE_LENGTH} characters or fewer.` : undefined;
    const badDate = DATE_PATTERN.test(date) ? undefined : 'Choose a start date.';
    setTitleError(badTitle);
    setDateError(badDate);
    setServerError(null);
    if (badTitle || badDate) return;

    // Only send what the person chose: empty means "keep the original".
    const json: { title?: string; startDate?: string } = { startDate: date };
    if (cleanTitle) json.title = cleanTitle;

    const created: { id?: string } = {};
    const ok = await run(
      async () => {
        const copy = await api<{ _id: string }>(`/itineraries/${itineraryId}/clone`, { method: 'POST', json });
        created.id = copy._id;
      },
      { success: 'Copied to your itineraries', onError: setServerError, refresh: false },
    );
    if (ok && created.id) {
      close();
      router.push(`/itineraries/${created.id}`);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Copy to my itineraries</Button>

      <Modal open={open} title="Copy this itinerary" onClose={close} hideCloseButton>
        <p className="mb-4 text-muted-500">
          You get your own private copy with the days, activities and budget. The original author is credited, and
          your changes never affect the original.
        </p>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <Input
            label="Title (optional)"
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            error={titleError}
            hint="Leave empty to keep the original title."
          />
          <Input
            label="Start date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            error={dateError}
            hint="Every day moves with it."
          />
          <FormError message={serverError} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" isLoading={pending}>
              Copy itinerary
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
