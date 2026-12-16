'use client';
// Task 72 (HTL-01, GEN-08): add and remove hotel photos. Hana Tarek
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { uploadImageFile, validateImageFile } from '@/components/shared/ImageUploader';
import { useAction } from '@/lib/use-action';
import { deleteHotelImage } from '@/lib/hotel-moderator-api';
import type { ModeratorHotel } from '@/lib/hotel-moderator-api';

const MAX_PHOTOS = 5;

interface HotelPhotosProps {
  hotel: ModeratorHotel;
  onSaved: (hotel: ModeratorHotel) => void;
}

export function HotelPhotos({ hotel, onSaved }: HotelPhotosProps) {
  const { run, pending } = useAction();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<string | null>(null);
  const full = hotel.images.length >= MAX_PHOTOS;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const problem = validateImageFile(file);
    setError(problem);
    if (problem) return;

    await run(
      async () => onSaved(await uploadImageFile<ModeratorHotel>(`/hotels/${encodeURIComponent(hotel._id)}/images`, file)),
      { success: 'Photo added.', onError: setError, refresh: false },
    );
  }

  async function confirmRemove() {
    if (!toRemove) return;
    setError(null);
    const ok = await run(async () => onSaved(await deleteHotelImage(hotel._id, toRemove)), {
      success: 'Photo removed.',
      onError: setError,
      refresh: false,
    });
    if (ok) setToRemove(null);
  }

  return (
    <div className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
      <h3 className="text-base font-semibold text-gray-900">Photos</h3>

      {hotel.images.length === 0 ? (
        <p className="mt-3 text-sm text-muted-500">No photos yet. Guests see photos on your hotel page.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {hotel.images.map((url, index) => (
            <li key={url} className="flex flex-col gap-1">
              <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-gray-100">
                <Image src={url} alt={`Photo ${index + 1} of ${hotel.name}`} fill sizes="200px" className="object-cover" />
              </div>
              <Button
                variant="ghost"
                size="small"
                onClick={() => setToRemove(url)}
                disabled={pending}
                aria-label={`Remove photo ${index + 1}`}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleFile}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        <Button
          variant="secondary"
          onClick={() => inputRef.current?.click()}
          isLoading={pending}
          disabled={full}
          aria-describedby="hotel-photo-hint"
        >
          Add photo
        </Button>
        <p id="hotel-photo-hint" className="mt-1 text-xs text-muted-500">
          {full
            ? `This hotel has ${MAX_PHOTOS} photos, the maximum. Remove one to add another.`
            : `JPG or PNG, up to 5 MB. ${hotel.images.length}/${MAX_PHOTOS} photos.`}
        </p>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger-600">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={toRemove !== null}
        title="Remove this photo?"
        message="Guests will no longer see this photo on your hotel page."
        confirmLabel="Remove photo"
        isLoading={pending}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </div>
  );
}