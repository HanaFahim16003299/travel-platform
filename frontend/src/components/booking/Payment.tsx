'use client';
import { useEffect, useRef, useState } from 'react';
import { loadStripe, type Stripe, type StripeElements } from '@stripe/stripe-js';
import { api } from '@/lib/api';
import { button, panel } from './shared';
type Props = {
  type: 'flight' | 'hotel';
  id: string;
  back: string;
  total: string;
  draft: boolean;
  accepted: boolean;
  expiry?: string;
};
type Intent = { _id: string; clientSecret?: string; status: string };
export default function Payment({ type, id, back, total, draft, accepted, expiry }: Props) {
  const [agree, setAgree] = useState(accepted);
  const [until, setUntil] = useState(expiry);
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payment, setPayment] = useState<Intent>();
  const [checking, setChecking] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const node = useRef<HTMLDivElement>(null);
  const form = useRef<{ stripe: Stripe; elements: StripeElements } | null>(null);
  const held = useRef(!draft);
  const retry = useRef('');
  useEffect(() => {
    if (!until) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, Date.parse(until) - Date.now()));
    return () => clearTimeout(timer);
  }, [until]);
  useEffect(
    () => () => {
      form.current?.elements.getElement('payment')?.destroy();
    },
    [],
  );
  useEffect(() => {
    if (!checking || !payment) return;
    let stopped = false,
      attempt = 0;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const result = await api<Intent>('/payments/' + payment?._id, { cache: 'no-store' });
        if (stopped) return;
        if (result.status === 'Succeeded') {
          const booking = await api<{ status: string }>('/' + type + '-bookings/' + id, { cache: 'no-store' });
          if (stopped) return;
          if (!['CONFIRMED', 'Confirmed', 'COMPLETED', 'Completed'].includes(booking.status)) {
            throw Error('Booking confirmation pending');
          }
          window.location.replace(back);
          return;
        }
        if (['Refunded', 'PartiallyRefunded'].includes(result.status)) {
          window.location.replace(back);
          return;
        }
        if (['Failed', 'Cancelled'].includes(result.status)) {
          retry.current = result.status === 'Failed' ? result._id : '';
          form.current?.elements.getElement('payment')?.destroy();
          form.current = null;
          setPayment(undefined);
          setChecking(false);
          setError('Payment did not complete. Please try again.');
          return;
        }
      } catch {
        if (stopped) return;
      }
      if (++attempt >= 15) {
        setChecking(false);
        setWaiting(true);
        return;
      }
      timer = setTimeout(poll, 2000);
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [checking, payment, back, type, id]);
  async function prepare() {
    setBusy(true);
    setError('');
    try {
      const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
      if (!key) throw Error('Stripe is not configured. Set the publishable key before checkout.');
      const stripe = await loadStripe(key);
      if (!stripe || !node.current) throw Error('Could not load Stripe. Please reload.');
      if (!held.current) {
        const hold = await api<{ holdExpiresAt: string }>('/flight-bookings/hold', {
          method: 'POST',
          json: { bookingId: id, acceptPolicies: true },
        });
        held.current = true;
        setUntil(hold.holdExpiresAt);
      } else if (!accepted && !draft) {
        await api('/bookings/' + type + '/' + id + '/accept-policies', { method: 'POST' });
      }
      const intent = retry.current
        ? await api<Intent>('/payments/' + retry.current + '/retry', { method: 'POST' })
        : await api<Intent>('/payments', { method: 'POST', json: { bookingType: type, bookingId: id } });
      retry.current = '';
      if (intent.status === 'Processing') {
        setPayment(intent);
        setChecking(true);
        return;
      }
      if (!intent.clientSecret) throw Error('Payment preparation is pending. Try again shortly.');
      const elements = stripe.elements({ clientSecret: intent.clientSecret });
      const widget = elements.create('payment');
      widget.on('loaderror', () => setError('Stripe could not load. Refresh to reconnect.'));
      widget.mount(node.current);
      form.current = { stripe, elements };
      setPayment(intent);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start checkout.');
    } finally {
      setBusy(false);
    }
  }
  async function pay() {
    if (!form.current) return;
    setBusy(true);
    setError('');
    try {
      const { stripe, elements } = form.current;
      const result = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
        confirmParams: { return_url: window.location.origin + back },
      });
      if (result.error) {
        if (result.error.type === 'card_error') {
          setChecking(true);
        }
        setError(result.error.message ?? 'Check your payment details.');
        return;
      }
      setChecking(true);
    } catch {
      setWaiting(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={panel}>
      {until && <p>Payment deadline · {new Date(until).toUTCString()}</p>}
      {!payment && (
        <label className="block">
          <input
            type="checkbox"
            checked={agree}
            disabled={busy || accepted}
            onChange={(e) => setAgree(e.target.checked)}
          />{' '}
          I accept the booking and cancellation policies.
        </label>
      )}
      <div ref={node} hidden={checking || waiting || expired} />
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {checking ? (
        <p role="status">Checking payment with the booking service…</p>
      ) : waiting ? (
        <>
          <p>Payment is unconfirmed. Check its status before trying again.</p>
          <button
            className={button}
            onClick={() => {
              setWaiting(false);
              setChecking(true);
            }}
          >
            Check status
          </button>
        </>
      ) : expired ? (
        <p>This hold expired. Start a new booking.</p>
      ) : (
        <button className={button} disabled={!agree || busy} onClick={payment ? pay : prepare}>
          {busy
            ? 'Please wait…'
            : payment
              ? 'Pay ' + total
              : draft && !until
                ? 'Hold seats and continue'
                : 'Continue to payment'}
        </button>
      )}
    </section>
  );
}
