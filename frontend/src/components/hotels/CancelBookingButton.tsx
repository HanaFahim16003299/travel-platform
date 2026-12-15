'use client';
// Cancel a hotel booking, showing the refund first (HTL-21): Joumana Hozayen (HT2)
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { cancelHotelBooking, getCancellationQuote } from '@/lib/hotel-bookings';
import { errorMessage, formatMoney } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';
import type { CancellationQuote } from '@/types/hotel-booking';

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const { showToast } = useToast();
  const { run, pending } = useAction();
  const [quote, setQuote] = useState<CancellationQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  // Step 1: ask the backend how much would come back, before anything is cancelled.
  async function openQuote() {
    setLoadingQuote(true);
    try {
      setQuote(await getCancellationQuote(bookingId));
    } catch (error) {
      showToast(errorMessage(error), 'error');
    } finally {
      setLoadingQuote(false);
    }
  }

  // Step 2: the user saw the refund and confirmed. refresh reloads the booking page.
  async function confirmCancel() {
    const ok = await run(() => cancelHotelBooking(bookingId), { success: 'Booking cancelled' });
    if (ok) setQuote(null);
  }

  const message = quote
    ? quote.refundAmount > 0
      ? `You will get back ${formatMoney(quote.refundAmount, quote.currency)} (${quote.refundPercent}%) of ` +
        `${formatMoney(quote.totalPrice, quote.currency)}. This cannot be undone.`
      : `Under the hotel's policy you get no refund (0% of ${formatMoney(quote.totalPrice, quote.currency)}). ` +
        'This cannot be undone.'
    : '';

  return (
    <>
      <Button variant="danger" onClick={openQuote} isLoading={loadingQuote}>
        Cancel booking
      </Button>
      <ConfirmDialog
        open={quote !== null}
        title="Cancel this booking?"
        message={message}
        confirmLabel="Yes, cancel it"
        isLoading={pending}
        onConfirm={confirmCancel}
        onCancel={() => setQuote(null)}
      />
    </>
  );
}
