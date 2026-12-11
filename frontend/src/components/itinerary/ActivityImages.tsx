'use client';
// Images of one activity: upload and remove: Hana Fahim
import { useRef, useState, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/api';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_IMAGES_PER_ACTIVITY } from '@/lib/itinerary-constants';
import { useAction } from '@/lib/use-action';
import type { Activity } from '@/types/itinerary';

// Until the shared image uploader (S1) is merged this uses a plain file input.
export function ActivityImages({ activity }: { activity: Activity }) {
  const { run, pending } = useAction();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  // GEN-03: removing a photo asks for confirmation first.
  const [toRemove, setToRemove] = useState<string | null>(null);
  const full = activity.images.length >= MAX_IMAGES_PER_ACTIVITY;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    if (!IMAGE_TYPES.includes(file.type)) return setError('Choose a JPG or PNG image.');
    if (file.size > MAX_IMAGE_BYTES) return setError('The image is larger than 5 MB.');
    const form = new FormData();
    form.append('image', file);
    await run(() => api(`/activities/${activity._id}/images`, { method: 'POST', body: form }), {
      success: 'Image added',
      onError: setError,
    });
  }

  async function confirmRemove() {
    if (!toRemove) return;
    setError(null);
    // The API identifies an image by the file name at the end of its url.
    const imageId = toRemove.split('/').pop() ?? '';
    const ok = await run(() => api(`/activities/${activity._id}/images/${encodeURIComponent(imageId)}`, { method: 'DELETE' }), {
      success: 'Image removed',
      onError: setError,
    });
    if (ok) setToRemove(null);
  }

  return (
    <div className="flex flex-col gap-2">
      {activity.images.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {activity.images.map((url, index) => (
            <li key={url + index} className="flex flex-col items-start gap-1">
              <div className="relative h-24 w-32 overflow-hidden rounded-card bg-gray-100">
                <Image src={url} alt={`Photo ${index + 1} of ${activity.name}`} fill sizes="128px" className="object-cover" />
              </div>
              <Button
                variant="ghost"
                size="small"
                onClick={() => setToRemove(url)}
                disabled={pending}
                aria-label={`Remove photo ${index + 1} of ${activity.name}`}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          onChange={handleFile}
          className="sr-only"
          id={`image-${activity._id}`}
          tabIndex={-1}
        />
        <Button
          variant="secondary"
          size="small"
          onClick={() => inputRef.current?.click()}
          isLoading={pending}
          disabled={full}
          aria-describedby={`image-hint-${activity._id}`}
        >
          Add photo
        </Button>
        <p id={`image-hint-${activity._id}`} className="mt-1 text-xs text-muted-500">
          {full ? 'This activity has 5 photos, the maximum.' : 'JPG or PNG, up to 5 MB, up to 5 photos.'}
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={toRemove !== null}
        title="Remove this photo?"
        message={`The photo will be removed from "${activity.name}".`}
        confirmLabel="Remove photo"
        isLoading={pending}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </div>
  );
}
