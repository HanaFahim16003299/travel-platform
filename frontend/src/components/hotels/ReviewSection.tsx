'use client';
// Leave, edit and delete my review of a completed stay (HTL-23): Joumana Hozayen (HT2)
import { useState } from 'react';
import type { FormEvent } from 'react';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { createReview, deleteReview, MAX_REVIEW_LENGTH, updateReview } from '@/lib/hotel-bookings';
import { formatDate } from '@/lib/format-date';
import { useAction } from '@/lib/use-action';
import type { HotelReview } from '@/types/hotel-booking';

interface ReviewSectionProps {
  bookingId: string;
  // My existing review of this stay, or null.
  review: HotelReview | null;
}

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`${rating} out of 5 stars`} className="text-lg text-yellow-500">
      {'★'.repeat(rating)}
      <span className="text-gray-300">{'★'.repeat(5 - rating)}</span>
    </span>
  );
}

export function ReviewSection({ bookingId, review }: ReviewSectionProps) {
  const { run, pending } = useAction();
  const [editing, setEditing] = useState(review === null);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? '');
  const [ratingError, setRatingError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    if (rating < 1 || rating > 5) {
      setRatingError('Choose from 1 to 5 stars.');
      return;
    }
    setRatingError(undefined);
    const text = comment.trim();
    const body = { rating, ...(text ? { comment: text } : {}) };
    // refresh (the default) reloads the page, so the saved review is shown from the server.
    const ok = await run(() => (review ? updateReview(review._id, body) : createReview(bookingId, body)), {
      success: review ? 'Review updated' : 'Thank you for your review',
      onError: setServerError,
    });
    if (ok) setEditing(false);
  }

  async function handleDelete() {
    if (!review) return;
    await run(() => deleteReview(review._id), { success: 'Review deleted' });
    setConfirmDelete(false);
  }

  if (review && !editing) {
    return (
      <div className="flex flex-col gap-2">
        <Stars rating={review.rating} />
        {review.comment && <p className="whitespace-pre-line wrap-break-word">{review.comment}</p>}
        <p className="text-sm text-muted-500">
          Written on {formatDate(review.createdAt)}
          {review.hidden && <span className="ml-2 text-danger-600">(hidden by a moderator)</span>}
        </p>
        <div className="flex gap-2">
          <Button
            size="small"
            variant="secondary"
            onClick={() => {
              setRating(review.rating);
              setComment(review.comment ?? '');
              setEditing(true);
            }}
          >
            Edit review
          </Button>
          <Button size="small" variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete review
          </Button>
        </div>
        <ConfirmDialog
          open={confirmDelete}
          title="Delete your review?"
          message="Your rating and comment will be removed from the hotel page. This cannot be undone."
          confirmLabel="Delete review"
          isLoading={pending}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-1">
        <legend className="text-sm font-medium">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              aria-label={`${value} star${value === 1 ? '' : 's'}`}
              aria-pressed={rating === value}
              onClick={() => setRating(value)}
              className={`text-3xl ${value <= rating ? 'text-yellow-500' : 'text-gray-300'} hover:scale-110`}
            >
              ★
            </button>
          ))}
        </div>
        {ratingError && <p className="text-sm text-danger-600">{ratingError}</p>}
      </fieldset>

      <TextAreaField
        label="Your comment (optional)"
        rows={4}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={MAX_REVIEW_LENGTH}
        hint={`${comment.length} / ${MAX_REVIEW_LENGTH}`}
      />
      <FormError message={serverError} />
      <div className="flex gap-2">
        <Button type="submit" isLoading={pending}>
          {review ? 'Save review' : 'Post review'}
        </Button>
        {review && (
          <Button variant="secondary" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
