import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverApi } from '@/lib/server-api';
import { formatMoney } from '@/lib/itinerary-format';
import { wrap, panel, button, validId, type FlightBooking } from '@/components/booking/shared';
import CancelFlight from '@/components/booking/CancelFlight';
export default async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validId(id)) notFound();
  const b = await serverApi<FlightBooking>('/flight-bookings/' + id, '/bookings/flights/' + id);
  if (!b._id) notFound();
  return (
    <div className={wrap}>
      <Link href="/bookings/flights">← My flight bookings</Link>
      <h1 className="text-3xl font-bold">{b.bookingReference ?? 'Flight booking'}</h1>
      <p>
        {b.status} · {formatMoney(b.totalPrice, b.currency)}
      </p>
      {b.segments.map((s, i) => (
        <section className={panel} key={i}>
          <strong>
            {s.flightNumber} · {s.cabinClass}
          </strong>
          <p>
            {new Date(s.departureAt).toUTCString()} → {new Date(s.arrivalAt).toUTCString()}
          </p>
        </section>
      ))}
      <section className={panel}>
        <h2 className="font-semibold">Passengers</h2>
        {b.passengers.map((p, i) => (
          <p key={i}>
            {p.firstName} {p.lastName} · {p.type} · Extra bags {p.extraBags ?? 0}{' '}
            {p.ticketNumber && ' · Ticket ' + p.ticketNumber}
          </p>
        ))}
      </section>
      {['Draft', 'Pending Payment'].includes(b.status) && (
        <Link className={button} href={'/checkout/flight/' + id}>
          Continue to checkout
        </Link>
      )}
      {['Confirmed', 'Completed'].includes(b.status) && (
        <a className={button} href={'/api/flight-bookings/' + id + '/e-ticket'} download>
          Download e-ticket (PDF)
        </a>
      )}
      {b.status === 'Confirmed' && <CancelFlight id={id} />}
      {b.status === 'Cancelled' && (
  <p>
    Refund · {formatMoney(b.refundAmount ?? 0, b.currency)} ·{' '}
    {b.refundStatus ?? 'No refund due'}

    {b.refundId && (
      <Link
        href={'/refunds/' + b.refundId}
        className="mt-2 block text-primary-700 underline"
      >
        View refund details
      </Link>
    )}
  </p>
)}
    </div>
  );
}
