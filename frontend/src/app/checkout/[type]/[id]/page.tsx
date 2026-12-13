import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverApi } from '@/lib/server-api';
import { formatMoney } from '@/lib/itinerary-format';
import type { HotelPolicies } from '@/types/hotel-booking';
import { panel, wrap, validId, type FlightBooking } from '@/components/booking/shared';
import Payment from '@/components/booking/Payment';

type Policy = {
  status: string;
  currency: string;
  totalPrice: number;
  policyAcceptedAt?: string;
  policies?: HotelPolicies;
  checkInTime?: string;
  checkOutTime?: string;
  segments?: {
    flightNumber: string;
    cabinClass: string;
    baggagePolicy: {
      freeCheckedBags: number;
      checkedBagWeightKg?: number;
      extraBagPrice: number;
      maxExtraBags: number;
    };
    cancellationPolicy: {
      cancellationTiers?: { daysBefore: number; refundPercent: number }[];
      refundable: boolean;
      refundPercentage: number;
      cancellationFee: number;
      cancellationDeadlineHours: number;
    };
  }[];
};

export default async function Checkout({ params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  if (!validId(id) || (type !== 'flight' && type !== 'hotel')) notFound();
  const path = '/checkout/' + type + '/' + id;
  const p = await serverApi<Policy>('/bookings/' + type + '/' + id + '/policies', path);
  const flight = type === 'flight' ? await serverApi<FlightBooking>('/flight-bookings/' + id, path) : null;
  const hotel =
    type === 'hotel'
      ? await serverApi<{ expiresAt?: string; checkIn: string; checkOut: string }>(
          '/hotel-bookings/' + id,
          path,
        )
      : null;
  const back = '/bookings/' + type + 's/' + id;
  const total = formatMoney(p.totalPrice, p.currency);
  return (
    <div className={wrap}>
      <Link href={back}>← Booking details</Link>
      <h1 className="text-3xl font-bold">Review and pay</h1>
      <section className={panel}>
        {hotel && (
          <p>
            Hotel stay · {hotel.checkIn.slice(0, 10)} to {hotel.checkOut.slice(0, 10)}
          </p>
        )}
        {flight && (
          <>
            <p>{flight.passengers.map((a) => a.firstName + ' ' + a.lastName).join(', ')}</p>
            <p>
              Fare {formatMoney(flight.baseFare, p.currency)} · Baggage{' '}
              {formatMoney(flight.baggageFees, p.currency)}
            </p>
          </>
        )}
        <h2 className="text-xl font-semibold">Total due · {total}</h2>
      </section>
      <section className={panel}>
        <h2 className="text-xl font-semibold">Booking policies</h2>
        {p.policies && (
          <>
            <p>
              Check-in {p.checkInTime ?? '—'} · Check-out {p.checkOutTime ?? '—'}
            </p>
            {p.policies.houseRules?.map((rule, i) => (
              <p key={i}>{rule}</p>
            ))}
            {p.policies.cancellationTiers.map((t, i) => (
              <p key={i}>
                {t.refundPercent}% back when cancelled at least {t.daysBeforeCheckIn} days before check-in.
              </p>
            ))}
          </>
        )}
        {p.segments?.map(({ flightNumber, cabinClass, baggagePolicy: b, cancellationPolicy: c }, i) => (
          <div key={i}>
            <strong>
              {flightNumber} · {cabinClass}
            </strong>
            <p>
              {b.freeCheckedBags} checked bags included{' '}
              {b.checkedBagWeightKg ? '(' + b.checkedBagWeightKg + ' kg each)' : ''}. Up to {b.maxExtraBags}{' '}
              extra at {formatMoney(b.extraBagPrice, p.currency)} each.
            </p>
            {c.cancellationTiers?.length ? (
              c.cancellationTiers.map((t, j) => (
                <p key={j}>
                  {t.refundPercent}% back at least {t.daysBefore} days before departure.
                </p>
              ))
            ) : (
              <p>
                {c.refundable
                  ? c.refundPercentage +
                    '% back minus ' +
                    formatMoney(c.cancellationFee, p.currency) +
                    ' when cancelled more than ' +
                    c.cancellationDeadlineHours +
                    ' hours before departure.'
                  : 'Non-refundable fare.'}
              </p>
            )}
          </div>
        ))}
        {flight && flight.segments.length > 1 && (
          <p>The first flight’s cancellation policy applies to the whole booking.</p>
        )}
      </section>
      {['DRAFT', 'PENDING_PAYMENT', 'Pending Payment'].includes(p.status) ? (
        <Payment
          key={id}
          id={id}
          type={type}
          back={back}
          total={total}
          draft={p.status === 'DRAFT'}
          accepted={!!p.policyAcceptedAt}
          expiry={flight?.holdExpiresAt ?? hotel?.expiresAt}
        />
      ) : (
        <p>Booking status · {p.status}</p>
      )}
    </div>
  );
}
