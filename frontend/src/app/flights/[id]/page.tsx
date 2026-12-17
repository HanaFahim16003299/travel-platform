// Flight details page: Mohamed Elhamy (FL1)
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import type { Metadata } from 'next';
import { CabinTable } from '@/components/flights/CabinTable';
import { TextLink } from '@/components/ui/TextLink';
import { getAirport, getFlight, durationLabel } from '@/lib/flights';
import { orNotFound } from '@/lib/or-not-found';
import { firstValue, parsePositiveInteger } from '@/lib/search-params';
import {
  formatDateInZone,
  formatInTimeZone,
  formatTimeInZone,
} from '@/lib/timezone';
import type { Airline, Flight } from '@/types/flight';

function airlineFromFlight(flight: Flight): Airline | null {
  return typeof flight.airlineId === 'object' ? flight.airlineId : null;
}

export async function generateMetadata({
  params,
}: PageProps<'/flights/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const flight = await orNotFound(getFlight(id));
  const airline = airlineFromFlight(flight);

  return {
    title: `${airline?.name ?? 'Flight'} ${flight.flightNumber}`,
    description: 'Flight details, cabins, baggage and airline policies.',
  };
}

export default async function FlightDetailsPage({
  params,
  searchParams,
}: PageProps<'/flights/[id]'>) {
  const { id } = await params;
  const query = await searchParams;
  const flight = await orNotFound(getFlight(id));
  const [departureAirport, arrivalAirport] = await Promise.all([
    getAirport(String(flight.departureAirportId)),
    getAirport(String(flight.arrivalAirportId)),
  ]);
  const airline = airlineFromFlight(flight);

  const selectedCabin = firstValue(query.cabin);
  const adultsValue = parsePositiveInteger(firstValue(query.adults));
  const adults = adultsValue ?? 1;
  const childrenValue = parsePositiveInteger(firstValue(query.children));
  const children = query.children === undefined ? 0 : childrenValue ?? 0;
  const infantsValue = parsePositiveInteger(firstValue(query.infants));
  const infants = query.infants === undefined ? 0 : infantsValue ?? 0;

  const partySize = adults + children + infants;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10">
      <TextLink href="/flights" className="w-fit">
        ← Flight search
      </TextLink>

      {flight.status !== 'scheduled' && (
        <div
          role="alert"
          className="rounded-card border border-danger-600/30 bg-red-50 px-4 py-4 text-danger-700"
        >
          <p className="font-semibold">
            {flight.status === 'cancelled'
              ? 'This flight has been cancelled.'
              : 'This flight has already departed.'}
          </p>
          <p className="text-sm">Booking is unavailable.</p>
        </div>
      )}

      <header className="flex flex-col gap-4 rounded-card border border-gray-200 bg-white p-5">
        <div>
          <p className="text-sm text-muted-500">{airline?.name ?? 'Unknown airline'}</p>
          <h1 className="text-3xl font-bold">{flight.flightNumber}</h1>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <div>
            <p className="text-sm font-medium text-primary-700">{departureAirport.iataCode}</p>
            <p className="font-semibold">{departureAirport.cityName}</p>
            <p className="text-sm text-muted-500">{departureAirport.name}</p>
            <p className="mt-2 font-semibold">
              {formatInTimeZone(flight.departureTime, departureAirport.timeZone)}
            </p>
            <p className="text-sm text-muted-500">
              {formatTimeInZone(flight.departureTime, departureAirport.timeZone)} local
            </p>
          </div>

          <div className="text-center">
            <p className="text-sm font-medium text-muted-500">
              {durationLabel(flight.departureTime, flight.arrivalTime)}
            </p>
            <div className="mx-auto my-2 h-px w-24 bg-gray-300" aria-hidden="true" />
          </div>

          <div className="sm:text-right">
            <p className="text-sm font-medium text-primary-700">{arrivalAirport.iataCode}</p>
            <p className="font-semibold">{arrivalAirport.cityName}</p>
            <p className="text-sm text-muted-500">{arrivalAirport.name}</p>
            <p className="mt-2 font-semibold">
              {formatInTimeZone(flight.arrivalTime, arrivalAirport.timeZone)}
            </p>
            <p className="text-sm text-muted-500">
              {formatDateInZone(flight.arrivalTime, arrivalAirport.timeZone)} local
            </p>
          </div>
        </div>
      </header>

      <section aria-labelledby="cabins-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="cabins-heading" className="text-2xl font-semibold">Cabins</h2>
            <p className="text-sm text-muted-500">{partySize} passengers</p>
          </div>
        </div>
        <CabinTable
          cabins={flight.cabins}
          flightId={flight._id}
          flightStatus={flight.status}
          adults={adults}
          childCount={children}
          infants={infants}
          selectedCabin={selectedCabin}
        />
      </section>

      {airline && (
        <section aria-labelledby="policy-heading" className="flex flex-col gap-4">
          <h2 id="policy-heading" className="text-2xl font-semibold">Airline policies</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {airline.baggagePolicy && (
              <div className="rounded-card border border-gray-200 p-4">
                <h3 className="font-semibold">Baggage</h3>
                <dl className="mt-3 grid gap-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-500">Carry-on bags</dt>
                    <dd>{airline.baggagePolicy.carryOnBags}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-500">Checked bags</dt>
                    <dd>{airline.baggagePolicy.checkedBags}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-500">Checked bag weight</dt>
                    <dd>
                      {airline.baggagePolicy.checkedBagWeightKg !== undefined
                        ? `${airline.baggagePolicy.checkedBagWeightKg} kg`
                        : 'Not specified'}
                    </dd>
                  </div>
                  {airline.baggagePolicy.carryOnWeightKg !== undefined && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-500">Carry-on weight</dt>
                      <dd>{airline.baggagePolicy.carryOnWeightKg} kg</dd>
                    </div>
                  )}
                  {airline.baggagePolicy.extraBagPrice !== undefined && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-500">Extra bag price</dt>
                      <dd>{airline.baggagePolicy.extraBagPrice} {PLATFORM_CURRENCY}</dd>
                    </div>
                  )}
                  {airline.baggagePolicy.maxExtraBags !== undefined && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-500">Maximum extra bags</dt>
                      <dd>{airline.baggagePolicy.maxExtraBags}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            {airline.cancellationPolicy && (
              <div className="rounded-card border border-gray-200 p-4">
                <h3 className="font-semibold">Cancellation and refund</h3>
                <dl className="mt-3 grid gap-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-500">Refundable</dt>
                    <dd>{airline.cancellationPolicy.refundable ? 'Yes' : 'No'}</dd>
                  </div>
                  {airline.cancellationPolicy.cancellationFee !== undefined && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-500">Cancellation fee</dt>
                      <dd>{airline.cancellationPolicy.cancellationFee} {PLATFORM_CURRENCY}</dd>
                    </div>
                  )}
                  {airline.cancellationPolicy.cancellationDeadlineHours !== undefined && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-500">Cancellation deadline</dt>
                      <dd>{airline.cancellationPolicy.cancellationDeadlineHours} hours</dd>
                    </div>
                  )}
                  {airline.cancellationPolicy.refundPercentage !== undefined && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted-500">Standard refund</dt>
                      <dd>{airline.cancellationPolicy.refundPercentage}%</dd>
                    </div>
                  )}
                  {airline.cancellationPolicy.tiers.length > 0 && (
                    <div>
                      <dt className="text-muted-500">Tiered refunds</dt>
                      <dd className="mt-1">
                        {airline.cancellationPolicy.tiers
                          .map(
                            (tier) =>
                              `${tier.daysBefore}+ days: ${tier.refundPercent}%`,
                          )
                          .join(' · ')}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
