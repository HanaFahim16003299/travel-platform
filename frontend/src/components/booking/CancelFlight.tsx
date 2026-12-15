'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/itinerary-format';
import { panel } from './shared';
type Quote = { rule: string; refundAmount: number; currency: string };
export default function CancelFlight({ id }: { id: string }) {
  const router = useRouter();
  const [quote, setQuote] = useState<Quote>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function act() {
    setBusy(true);
    setError('');
    try {
      const path = '/flight-bookings/' + id;
      if (!quote) setQuote(await api<Quote>(path + '/cancellation-quote', { cache: 'no-store' }));
      else {
        await api(path + '/cancel', { method: 'POST' });
        router.refresh();
        return;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
      setQuote(undefined);
    }
    setBusy(false);
  }
  return (
    <div className={panel}>
      {quote && (
        <>
          <p>{quote.rule}</p>
          <p>
            Estimated refund · {formatMoney(quote.refundAmount, quote.currency)}. Cancelling releases all
            seats and cannot be undone.
          </p>
          <button className="mr-5" disabled={busy} onClick={() => setQuote(undefined)}>
            Keep booking
          </button>
        </>
      )}
      <button disabled={busy} className="font-semibold text-red-700" onClick={act}>
        {busy ? 'Please wait…' : quote ? 'Confirm cancellation' : 'Check cancellation refund'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
