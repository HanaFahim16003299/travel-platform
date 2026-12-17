// Row STR: pays a held booking with a real Stripe test payment, never a fake id.
import Stripe from 'stripe';
import type { AuthUser } from '../auth/decorators.js';
import { BookingType } from '../payments/enums/payment.enums.js';
import { PaymentsService } from '../payments/payments.service.js';
import type { SeedContext } from './seed-context.js';

const TEST_CARD = 'pm_card_visa';

/** Stops with a clear message when a key is missing or is not a test key. */
export function stripeTestSettings() {
  const key = process.env.STRIPE_SECRET_KEY ?? '';
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? '';
  if (!key || !webhookSecret)
    throw new Error('The bookings need STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in backend/.env');
  if (!/^(sk|rk)_test_/.test(key)) throw new Error('STRIPE_SECRET_KEY is not a test key, so the seed stops here');
  return { stripe: new Stripe(key), webhookSecret };
}

/** Confirms the PaymentIntent like the checkout page, then delivers its signed "succeeded" event. */
export async function payBooking(ctx: SeedContext, user: AuthUser, bookingType: BookingType, bookingId: string) {
  const { stripe, webhookSecret } = stripeTestSettings();
  const payments = ctx.service(PaymentsService);
  const { stripePaymentIntentId } = await payments.createPayment(user, { bookingType, bookingId });
  const intent = await stripe.paymentIntents.confirm(stripePaymentIntentId!, { payment_method: TEST_CARD });
  if (intent.status !== 'succeeded') throw new Error(`Stripe answered "${intent.status}" for booking ${bookingId}`);

  const payload = JSON.stringify({
    id: `evt_seed_${intent.id}`,
    object: 'event',
    type: 'payment_intent.succeeded',
    data: { object: intent },
  });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret: webhookSecret });
  await payments.handleWebhook(Buffer.from(payload), signature);
}
