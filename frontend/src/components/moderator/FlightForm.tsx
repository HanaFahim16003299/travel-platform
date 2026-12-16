'use client';
// Task 82 (FLT-02, FLT-03, FLT-04): one form to create or edit a flight. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { AirportAutocomplete } from '@/components/shared/ReferenceSelects';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { useAction } from '@/lib/use-action';
import { CABIN_CLASSES, createFlight, toAirportInput, updateFlight } from '@/lib/airline-moderator-api';
import type { Airport, CabinClass, FlightInput, ModeratorFlight } from '@/lib/airline-moderator-api';

interface FlightFormProps {
  airlineId: string;
  /** Leave out to create a flight; pass one to edit it. */
  flight?: ModeratorFlight;
  airports: Map<string, Airport>;
  onSaved: () => void;
  onCancel: () => void;
}

interface CabinRow {
  key: string;
  cabinClass: CabinClass;
  capacity: string;
  price: string;
  freeCheckedBags: string;
  checkedBagWeightKg: string;
}

const newCabin = (cabinClass: CabinClass = 'economy'): CabinRow => ({
  key: crypto.randomUUID(),
  cabinClass,
  capacity: '',
  price: '',
  freeCheckedBags: '1',
  checkedBagWeightKg: '23',
});

const FLIGHT_NUMBER = /^[A-Z0-9]{2,20}$/;

export function FlightForm({ airlineId, flight, airports, onSaved, onCancel }: FlightFormProps) {
  const { run, pending } = useAction();
  const editing = flight !== undefined;

  // When editing, show the stored UTC times in each airport's own local time.
  const zoneOf = (airportId: string) => airports.get(airportId)?.timeZone ?? 'UTC';
  const initial = {
    flightNumber: flight?.flightNumber ?? '',
    departureAirportId: flight?.departureAirportId ?? '',
    arrivalAirportId: flight?.arrivalAirportId ?? '',
    departureTime: flight ? toAirportInput(flight.departureTime, zoneOf(flight.departureAirportId)) : '',
    arrivalTime: flight ? toAirportInput(flight.arrivalTime, zoneOf(flight.arrivalAirportId)) : '',
  };

  const [form, setForm] = useState(initial);
  const [cabins, setCabins] = useState<CabinRow[]>([newCabin()]);
  const [error, setError] = useState('');

  const set = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const updateCabin = (key: string, field: keyof Omit<CabinRow, 'key'>, value: string) =>
    setCabins((rows) => rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  const addCabin = () => {
    const unused = CABIN_CLASSES.find((c) => !cabins.some((row) => row.cabinClass === c.value));
    if (unused) setCabins((rows) => [...rows, newCabin(unused.value)]);
  };
  const removeCabin = (key: string) => setCabins((rows) => rows.filter((row) => row.key !== key));

  function validate(): string {
    if (!FLIGHT_NUMBER.test(form.flightNumber.trim().toUpperCase()))
      return 'Enter a flight number with 2–20 letters or digits, for example HA101.';
    if (!form.departureAirportId || !form.arrivalAirportId) return 'Choose both airports.';
    if (form.departureAirportId === form.arrivalAirportId) return 'Departure and arrival airports must be different.';
    if (!form.departureTime || !form.arrivalTime) return 'Enter both the departure and the arrival time.';
    if (editing) return '';

    if (cabins.length === 0) return 'Add at least one cabin.';
    const classes = new Set<CabinClass>();
    for (const row of cabins) {
      if (classes.has(row.cabinClass)) return 'Each cabin class can only be listed once.';
      classes.add(row.cabinClass);
      const capacity = Number(row.capacity);
      if (!Number.isInteger(capacity) || capacity < 1) return 'Each cabin needs at least 1 seat (a whole number).';
      if (!(Number(row.price) > 0)) return 'Each cabin needs a ticket price above 0.';
      const bags = Number(row.freeCheckedBags);
      if (row.freeCheckedBags === '' || !Number.isInteger(bags) || bags < 0) return 'Free checked bags: a whole number, 0 or more.';
      if (!(Number(row.checkedBagWeightKg) > 0)) return 'Bag weight must be above 0 kg.';
    }
    return '';
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    const details = {
      flightNumber: form.flightNumber.trim().toUpperCase(),
      departureAirportId: form.departureAirportId,
      arrivalAirportId: form.arrivalAirportId,
      departureTime: form.departureTime, // airport-local, no offset: the backend converts it
      arrivalTime: form.arrivalTime,
    };

    const ok = await run(
      () => {
        if (!editing) {
          const input: FlightInput = {
            airlineId,
            ...details,
            cabins: cabins.map((row) => ({
              cabinClass: row.cabinClass,
              capacity: Number(row.capacity),
              price: Number(row.price),
              freeCheckedBags: Number(row.freeCheckedBags),
              checkedBagWeightKg: Number(row.checkedBagWeightKg),
            })),
          };
          return createFlight(input);
        }
        // Editing: send only what changed (a route change is refused once the flight has bookings).
        const changes = Object.fromEntries(
          Object.entries(details).filter(([key, value]) => value !== initial[key as keyof typeof initial]),
        );
        return updateFlight(flight._id, changes);
      },
      { success: editing ? 'Flight updated.' : 'Flight created.', onError: setError, refresh: false },
    );
    if (ok) onSaved();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Flight number"
          hint="For example HA101"
          maxLength={20}
          value={form.flightNumber}
          onChange={(e) => set('flightNumber', e.target.value.toUpperCase())}
        />
        <div className="hidden sm:block" />
        <AirportAutocomplete
          label="From (departure airport)"
          value={form.departureAirportId}
          onSelect={(airport) => set('departureAirportId', airport._id)}
        />
        <AirportAutocomplete
          label="To (arrival airport)"
          value={form.arrivalAirportId}
          onSelect={(airport) => set('arrivalAirportId', airport._id)}
        />
        <Input
          label="Departure (local time at departure airport)"
          type="datetime-local"
          value={form.departureTime}
          onChange={(e) => set('departureTime', e.target.value)}
        />
        <Input
          label="Arrival (local time at arrival airport)"
          type="datetime-local"
          value={form.arrivalTime}
          onChange={(e) => set('arrivalTime', e.target.value)}
        />
      </div>

      {editing ? (
        <p className="text-sm text-muted-500">Cabins, seats and prices are changed on the flight&apos;s own page.</p>
      ) : (
        <fieldset>
          <legend className="text-sm font-semibold text-gray-900">Cabins</legend>
          <ul className="mt-2 space-y-4">
            {cabins.map((row) => (
              <li key={row.key} className="rounded-card border border-gray-200 p-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`class-${row.key}`} className="text-sm font-medium">Class</label>
                    <select
                      id={`class-${row.key}`}
                      value={row.cabinClass}
                      onChange={(e) => updateCabin(row.key, 'cabinClass', e.target.value)}
                      className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-offset-1 focus:outline-primary-600"
                    >
                      {CABIN_CLASSES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input label="Seats" type="number" min={1} value={row.capacity} onChange={(e) => updateCabin(row.key, 'capacity', e.target.value)} />
                  <Input
                    label={`Ticket price (${PLATFORM_CURRENCY})`}
                    type="number"
                    min={0.01}
                    step="0.01"
                    value={row.price}
                    onChange={(e) => updateCabin(row.key, 'price', e.target.value)}
                  />
                  <Input
                    label="Free checked bags"
                    type="number"
                    min={0}
                    value={row.freeCheckedBags}
                    onChange={(e) => updateCabin(row.key, 'freeCheckedBags', e.target.value)}
                  />
                  <Input
                    label="Max kg per bag"
                    type="number"
                    min={1}
                    step="0.5"
                    value={row.checkedBagWeightKg}
                    onChange={(e) => updateCabin(row.key, 'checkedBagWeightKg', e.target.value)}
                  />
                  <div className="flex items-end">
                    {cabins.length > 1 && (
                      <Button type="button" variant="ghost" onClick={() => removeCabin(row.key)}>
                        Remove cabin
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {cabins.length < CABIN_CLASSES.length && (
            <Button type="button" variant="ghost" className="mt-2" onClick={addCabin}>
              + Add cabin
            </Button>
          )}
        </fieldset>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={pending}>
          {editing ? 'Save changes' : 'Create flight'}
        </Button>
      </div>
    </form>
  );
}