// Round-trip selection summary: Mohamed Elhamy (FL1), finished by Mohamed Hesham
// Shows the outbound and return flights picked on the search page and, once both
// are picked and fit together, links to the booking page with both ids so the
// trip is booked as one booking (POST /flight-bookings with outbound + inbound).
import Link from 'next/link';
import { bookingHref, cabinIdForClass } from '@/lib/flights';
import { formatInTimeZone } from '@/lib/timezone';
import type { Airport, CabinClass, Flight } from '@/types/flight';

interface RoundTripSummaryProps {
  outbound: Flight | null;
  inbound: Flight | null;
  origin: Airport;
  destination: Airport;
  cabin: CabinClass | '';
  adults: number;
  childCount: number;
  infants: number;
  clearHref: string;
}

// Same rules the backend checks in createDraft, so the user sees the problem before
// filling in the passenger form.
export function roundTripProblem(outbound: Flight, inbound: Flight): string | null {
  if (
    String(inbound.departureAirportId) !== String(outbound.arrivalAirportId) ||
    String(inbound.arrivalAirportId) !== String(outbound.departureAirportId)
  ) {
    return 'The return flight must fly the reverse route.';
  }
  if (new Date(inbound.departureTime) <= new Date(outbound.arrivalTime)) {
    return 'The return flight must leave after the outbound flight lands.';
  }
  return null;
}

function Leg({
  label,
  flight,
  from,
  to,
}: {
  label: string;
  flight: Flight | null;
  from: Airport;
  to: Airport;
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold uppercase text-muted-500">{label}</p>
      {flight ? (
        <>
          <p className="font-semibold">
            {flight.flightNumber} · {from.iataCode} → {to.iataCode}
          </p>
          <p className="text-sm text-muted-500">
            {formatInTimeZone(flight.departureTime, from.timeZone)}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-500">Not chosen yet</p>
      )}
    </div>
  );
}

export function RoundTripSummary({
  outbound,
  inbound,
  origin,
  destination,
  cabin,
  adults,
  childCount,
  infants,
  clearHref,
}: RoundTripSummaryProps) {
  const problem = outbound && inbound ? roundTripProblem(outbound, inbound) : null;
  const ready = outbound && inbound && !problem;

  return (
    <section
      aria-labelledby="round-trip-heading"
      className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-card border border-primary-600/30 bg-primary-50 p-4 shadow-lg sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="round-trip-heading" className="text-lg font-semibold">
          Your round trip
        </h2>
        {(outbound || inbound) && (
          <Link href={clearHref} scroll={false} className="text-sm text-primary-600 hover:underline">
            Clear selection
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Leg label="Outbound" flight={outbound} from={origin} to={destination} />
        <Leg label="Return" flight={inbound} from={destination} to={origin} />
      </div>

      {problem && (
        <p role="alert" className="text-sm font-medium text-danger-700">
          {problem} Choose another return flight.
        </p>
      )}

      {ready ? (
        <Link
          href={bookingHref(outbound._id, {
            cabinId: cabinIdForClass(outbound, cabin),
            returnFlightId: inbound._id,
            returnCabinId: cabinIdForClass(inbound, cabin),
            adults,
            children: childCount,
            infants,
          })}
          className="inline-flex h-10 w-fit items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          Book round trip
        </Link>
      ) : (
        !problem && (
          <p className="text-sm text-muted-500">
            Pick one outbound and one return flight below to book them together.
          </p>
        )
      )}
    </section>
  );
}
