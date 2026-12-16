import Link from 'next/link';
import { notFound } from 'next/navigation';
import { panel, validId, wrap } from '@/components/booking/shared';
import { serverApi } from '@/lib/server-api';
import { formatMoney } from '@/lib/itinerary-format';

export const metadata = {
  title: 'Refund details',
  robots: { index: false },
};

type Refund = {
  bookingType: 'hotel' | 'flight';
  bookingId: string;
  amount: number;
  currency: string;
  status: 'Pending' | 'Succeeded' | 'Failed';
  reason?: string;
  createdAt: string;
  processedAt?: string;
  stripeRefundId?: string;
};

const states = {
  Pending: [
    'bg-amber-50 text-amber-900',
    'Your refund is being processed. Check again for an update.',
  ],
  Succeeded: [
    'bg-green-50 text-green-900',
    'The refund was issued. Your bank may take time to show it.',
  ],
  Failed: [
    'bg-red-50 text-red-900',
    'The refund could not be completed. Keep your refund reference for support.',
  ],
};

export default async function RefundPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!validId(id)) notFound();

  const path = '/refunds/' + id;

  const refund = await serverApi<Refund>(path, path);

  const [color, message] = states[refund.status];

  const booking =
    '/bookings/' + refund.bookingType + 's/' + refund.bookingId;

  const rows = [
    ['Refund reference', id],
    ['Requested', new Date(refund.createdAt).toUTCString()],
    [
      'Processed',
      refund.processedAt &&
        new Date(refund.processedAt).toUTCString(),
    ],
    ['Reason', refund.reason],
    ['Stripe reference', refund.stripeRefundId],
  ];

  return (
    <div className={wrap}>
      <Link
        href={booking}
        className="text-primary-700 hover:underline"
      >
        ← View {refund.bookingType} booking
      </Link>

      <h1 className="text-3xl font-bold">
        Refund details
      </h1>

      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold">
            {formatMoney(refund.amount, refund.currency)}
          </h2>

          <span
            className={
              'rounded-full px-3 py-1 text-sm font-medium ' + color
            }
          >
            {refund.status}
          </span>
        </div>

        <p>{message}</p>

        <dl className="divide-y divide-gray-100">
          {rows.map(
            ([label, value]) =>
              value && (
                <div
                  key={label}
                  className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]"
                >
                  <dt className="text-muted-500">{label}</dt>

                  <dd className="break-words [overflow-wrap:anywhere]">
                    {value}
                  </dd>
                </div>
              ),
          )}
        </dl>

        {refund.status === 'Pending' && (
          <form action={path} method="get">
            <button className="font-medium text-primary-700 underline">
              Refresh status
            </button>
          </form>
        )}
      </section>
    </div>
  );
}