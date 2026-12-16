'use client';
// Task 86 (GEN-08): upload, replace or remove the airline logo. Hana Tarek
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { uploadImageFile, validateImageFile } from '@/components/shared/ImageUploader';
import { useAction } from '@/lib/use-action';
import { deleteAirlineLogo } from '@/lib/airline-moderator-api';
import type { ModeratorAirline } from '@/lib/airline-moderator-api';

interface AirlineLogoProps {
  airline: ModeratorAirline;
  onSaved: (airline: ModeratorAirline) => void;
}

export function AirlineLogo({ airline, onSaved }: AirlineLogoProps) {
  const { run, pending } = useAction();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const problem = validateImageFile(file);
    setError(problem);
    if (problem) return;

    await run(
      async () => onSaved(await uploadImageFile<ModeratorAirline>(`/airlines/${encodeURIComponent(airline._id)}/logo`, file)),
      { success: airline.logo ? 'Logo replaced.' : 'Logo added.', onError: setError, refresh: false },
    );
  }

  async function remove() {
    setError(null);
    const ok = await run(async () => onSaved(await deleteAirlineLogo(airline._id)), {
      success: 'Logo removed.',
      onError: setError,
      refresh: false,
    });
    if (ok) setConfirmRemove(false);
  }

  return (
    <div className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
      <h3 className="text-base font-semibold text-gray-900">Logo</h3>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-card border border-gray-200 bg-gray-50">
          {airline.logo ? (
            <Image src={airline.logo} alt={`${airline.name} logo`} fill sizes="96px" className="object-contain p-2" />
          ) : (
            <span className="font-mono text-lg font-semibold text-gray-400" aria-hidden="true">
              {airline.code}
            </span>
          )}
        </div>

        {airline.isActive ? (
          <div>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleFile}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => inputRef.current?.click()} isLoading={pending} aria-describedby="logo-hint">
                {airline.logo ? 'Replace logo' : 'Upload logo'}
              </Button>
              {airline.logo && (
                <Button variant="ghost" onClick={() => setConfirmRemove(true)} disabled={pending}>
                  Remove
                </Button>
              )}
            </div>
            <p id="logo-hint" className="mt-1 text-xs text-muted-500">
              JPG or PNG, up to 5 MB. A square image looks best. Travellers see it next to your flights.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-500">The logo can be changed again once an administrator reactivates the airline.</p>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-600">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={confirmRemove}
        title="Remove the logo?"
        message="Your flights will show the airline code instead of a logo until you upload a new one."
        confirmLabel="Remove logo"
        isLoading={pending}
        onConfirm={remove}
        onCancel={() => setConfirmRemove(false)}
      />
    </div>
  );
}