'use client';
// Tasks 83 + 84 (FLT-04, FLT-29): one flight's cabins (and, next, its bookings). Hana Tarek
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { FlightBookings } from '@/components/moderator/FlightBookings';
import { CabinForm } from '@/components/moderator/CabinForm';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { formatMoney } from '@/lib/itinerary-format';
import { airlineErrorMessage } from '@/lib/airline-moderator-errors';
import { CABIN_CLASSES, formatAirportTime, getFlightDetails, listAirports, soldSeats } from '@/lib/airline-moderator-api';
import type { Airport, FlightCabin, FlightDetails } from '@/lib/airline-moderator-api';

type CabinEditor = null | 'new' | FlightCabin;

const classLabel = (value: string) => CABIN_CLASSES.find((c) => c.value === value)?.label ?? value;

export default function FlightDetailsPage() {
  const { id: flightId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const airlineId = user?.assignedProvider?.providerId ?? '';

  const [flight, setFlight] = useState<FlightDetails | null>(null);
  const [airports, setAirports] = useState<Map<string, Airport>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [editor, setEditor] = useState<CabinEditor>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getFlightDetails(flightId), listAirports()])
      .then(([found, airportPage]) => {
        if (!active) return;
        setFlight(found);
        setAirports(new Map(airportPage.data.map((a) => [a._id, a])));
        setError(null);
      })
      .catch((err) => {
        if (active) setError(airlineErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [flightId, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  function retry() {
    setLoading(true);
    setError(null);
    reload();
  }

  const backLink = (
    <Link href="/moderator/airline/flights" className="text-sm font-medium text-primary-700 hover:underline">
      ← All flights
    </Link>
  );

  if (loading) return <LoadingState label="Loading flight..." />;
  if (error || !flight) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState title="Could not load this flight" message={error ?? undefined} onRetry={retry} />
      </div>
    );
  }

  // GET /flights/:id is public, so check here that the flight belongs to this moderator's airline.
  const ownerId = typeof flight.airlineId === 'string' ? flight.airlineId : flight.airlineId._id;
  if (ownerId !== airlineId) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState title="Not your airline's flight" message="You can only manage the flights of your own airline." />
      </div>
    );
  }

  const departure = airports.get(flight.departureAirportId);
  const arrival = airports.get(flight.arrivalAirportId);
  const scheduled = flight.status === 'scheduled';
  const usedClasses = flight.cabins.map((c) => c.cabinClass);
  const canAddCabin = scheduled && usedClasses.length < CABIN_CLASSES.length;

  return (
    <section className="space-y-6">
      {backLink}

      {/* The flight */}
      <div className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-mono text-xl font-semibold text-gray-900">{flight.flightNumber}</h2>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-700">{flight.status}</span>
        </div>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-500">From</dt>
            <dd className="font-medium">
              {departure ? `${departure.iataCode} · ${departure.cityName}` : '—'}
              <span className="block font-normal text-muted-500">
                {formatAirportTime(flight.departureTime, departure?.timeZone ?? 'UTC')} local time
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-muted-500">To</dt>
            <dd className="font-medium">
              {arrival ? `${arrival.iataCode} · ${arrival.cityName}` : '—'}
              <span className="block font-normal text-muted-500">
                {formatAirportTime(flight.arrivalTime, arrival?.timeZone ?? 'UTC')} local time
              </span>
            </dd>
          </div>
        </dl>
        {!scheduled && (
          <p role="status" className="mt-4 text-sm text-muted-500">
            This flight is {flight.status}, so its cabins can no longer be changed.
          </p>
        )}
      </div>

      {/* Cabins (Task 83) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-gray-900">Cabins</h3>
          {canAddCabin && <Button onClick={() => setEditor('new')}>+ Add cabin</Button>}
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {flight.cabins.map((cabin) => (
            <li key={cabin._id} className="rounded-card border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-gray-900">{classLabel(cabin.cabinClass)}</p>
                {scheduled && (
                  <Button size="small" variant="secondary" onClick={() => setEditor(cabin)} aria-label={`Edit ${classLabel(cabin.cabinClass)} cabin`}>
                    Edit
                  </Button>
                )}
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-500">Seats sold</dt>
                <dd>
                  {soldSeats(cabin)} / {cabin.capacity}
                </dd>
                <dt className="text-muted-500">Seats left</dt>
                <dd>{cabin.availableSeats}</dd>
                <dt className="text-muted-500">Ticket price</dt>
                <dd>{formatMoney(cabin.price, PLATFORM_CURRENCY)}</dd>
                <dt className="text-muted-500">Free bags</dt>
                <dd>
                  {cabin.freeCheckedBags ?? 0} × {cabin.checkedBagWeightKg ?? '—'} kg
                </dd>
              </dl>
            </li>
          ))}
        </ul>
      </div>

      <FlightBookings flightId={flight._id} flightNumber={flight.flightNumber} />

      <Modal open={editor !== null} title={editor === 'new' ? 'Add a cabin' : 'Edit cabin'} onClose={() => setEditor(null)} hideCloseButton>
        {editor !== null && (
          <CabinForm
            key={editor === 'new' ? 'new' : editor._id}
            flightId={flight._id}
            cabin={editor === 'new' ? undefined : editor}
            usedClasses={usedClasses}
            onCancel={() => setEditor(null)}
            onSaved={() => {
              setEditor(null);
              reload();
            }}
          />
        )}
      </Modal>
    </section>
  );
}