// Flight result card: Mohamed Elhamy (FL1)
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import Link from 'next/link';
import { durationLabel } from '@/lib/flights';
import { formatMoney } from '@/lib/itinerary-format';
import {
  formatDateInZone,
  formatFlightLegTime,
} from '@/lib/timezone';
import type { Airline, Airport, Flight } from '@/types/flight';

interface FlightCardProps {
  flight: Flight;
  airline?: Airline;
  departureAirport: Airport;
  arrivalAirport: Airport;
  cabin?: string;
  adults: number;
  childCount: number;
  infants: number;
  // Round trip: a link that picks this flight as the outbound or the return leg.
  selectHref?: string;
  selectLabel?: string;
  selected?: boolean;
}

const primaryLinkClasses =
  'inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';
const secondaryLinkClasses =
  'inline-flex h-10 items-center justify-center rounded-card border border-gray-300 bg-white px-4 font-medium text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

function airportDateKey(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function FlightCard({
  flight,
  airline,
  departureAirport,
  arrivalAirport,
  cabin,
  adults,
  childCount,
  infants,
  selectHref,
  selectLabel = 'Select',
  selected = false,
}: FlightCardProps) {
  const lowestCabin = flight.cabins.reduce<(typeof flight.cabins)[number] | null>(
    (lowest, current) => (!lowest || current.price < lowest.price ? current : lowest),
    null,
  );
  const price = flight.lowestPrice ?? lowestCabin?.price;
  const currency = lowestCabin?.currency ?? PLATFORM_CURRENCY;
  const airlineName =
    typeof flight.airlineId === 'object' ? flight.airlineId.name : airline?.name;

  const departureDateKey = airportDateKey(flight.departureTime, departureAirport.timeZone);
  const arrivalDateKey = airportDateKey(flight.arrivalTime, arrivalAirport.timeZone);
  const landsAnotherDay =
    departureDateKey !== '' && arrivalDateKey !== '' && departureDateKey !== arrivalDateKey;

  const query = new URLSearchParams();
  if (cabin) query.set('cabin', cabin);
  query.set('adults', String(adults));
  query.set('children', String(childCount));
  query.set('infants', String(infants));
  const detailsHref = `/flights/${encodeURIComponent(flight._id)}?${query.toString()}`;

  return (
    <article
      className={`flex flex-col gap-4 rounded-card border bg-white p-4 shadow-sm sm:p-5 ${
        selected ? 'border-primary-600 ring-2 ring-primary-600/30' : 'border-gray-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900">{airlineName ?? 'Unknown airline'}</p>
          <p className="text-sm text-muted-500">{flight.flightNumber}</p>
        </div>
        {price !== undefined && (
          <p className="text-right">
            <span className="block text-xs text-muted-500">From</span>
            <span className="font-semibold text-primary-700">
              {formatMoney(price, currency)}
            </span>
            <span className="block text-xs text-muted-500">per person</span>
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div>
          <p className="text-lg font-semibold">
            {formatFlightLegTime(
              flight.departureTime,
              departureAirport.iataCode,
              departureAirport.timeZone,
            )}
          </p>
          <p className="text-sm text-muted-500">
            {formatDateInZone(flight.departureTime, departureAirport.timeZone)}
          </p>
        </div>

        <div className="text-center">
          <p className="text-sm font-medium text-muted-500">
            {durationLabel(flight.departureTime, flight.arrivalTime)}
          </p>
          <div className="mx-auto my-1 h-px w-20 bg-gray-300" aria-hidden="true" />
          <p className="text-xs text-muted-500">Direct</p>
        </div>

        <div className="sm:text-right">
          <p className="text-lg font-semibold">
            {formatFlightLegTime(
              flight.arrivalTime,
              arrivalAirport.iataCode,
              arrivalAirport.timeZone,
            )}
            {landsAnotherDay && <span className="ml-2 text-sm text-danger-600">+1</span>}
          </p>
          <p className="text-sm text-muted-500">
            {formatDateInZone(flight.arrivalTime, arrivalAirport.timeZone)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {flight.cabins.map((flightCabin) => (
          <span
            key={flightCabin._id}
            className={`rounded-card px-2 py-1 text-xs font-medium ${
              flightCabin.availableSeats <= 3
                ? 'bg-red-50 text-danger-700'
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            {flightCabin.cabinClass.replace('_', ' ')} · {flightCabin.availableSeats} seats
          </span>
        ))}
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href={detailsHref}
          className={selectHref ? secondaryLinkClasses : primaryLinkClasses}
        >
          View details
        </Link>
        {selectHref &&
          (selected ? (
            <span className="inline-flex h-10 items-center px-2 font-medium text-primary-700">
              Selected
            </span>
          ) : (
            <Link href={selectHref} scroll={false} className={primaryLinkClasses}>
              {selectLabel}
            </Link>
          ))}
      </div>
    </article>
  );
}
