'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/itinerary-format';
import { panel, field, button, MAX_PASSENGERS, type PassengerType } from './shared';
export type Flight = {
  _id: string;
  flightNumber: string;
  departureTime: string;
  arrivalTime: string;
  cabins: { _id: string; cabinClass: string; availableSeats: number; price: number; currency: string }[];
};
export default function Passengers({
  flights,
  selected,
  initialTypes = ['ADULT'],
}: {
  flights: Flight[];
  selected: (string | undefined)[];
  // One entry per passenger, from the search link (adults, children, infants).
  initialTypes?: PassengerType[];
}) {
  const [count, setCount] = useState(initialTypes.length);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const [outbound, inbound] = flights.map((f, i) => ({ flightId: f._id, cabinId: read('cabin' + i) }));
    const passengers = Array.from({ length: count }, (_, i) => ({
      firstName: read('first' + i),
      lastName: read('last' + i),
      dateOfBirth: read('dob' + i),
      documentNumber: read('doc' + i),
      type: read('type' + i),
      extraBags: Number(read('bags' + i)),
    }));
    setError('');
    setBusy(true);
    try {
      const draft = await api<{ _id: string }>('/flight-bookings', {
        method: 'POST',
        json: { outbound, inbound, passengers },
      });
      router.push('/checkout/flight/' + draft._id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create booking.');
      setBusy(false);
    }
  }
  return (
    <form className="space-y-5" onSubmit={submit}>
      {flights.map((f, i) => (
        <section className={panel} key={i}>
          <h2 className="text-xl font-semibold">
            {i ? 'Return' : 'Outbound'} · {f.flightNumber}
          </h2>
          <p>
            {new Date(f.departureTime).toUTCString()} → {new Date(f.arrivalTime).toUTCString()}
          </p>
          <label>
            Cabin
            <select
              className={field}
              name={'cabin' + i}
              required
              defaultValue={
                f.cabins.some((c) => c._id === selected[i] && c.availableSeats > 0) ? selected[i] : ''
              }
            >
              <option value="">Choose a cabin</option>
              {f.cabins.map((c) => (
                <option key={c._id} value={c._id} disabled={!c.availableSeats}>
                  {c.cabinClass.replace('_', ' ')} · {formatMoney(c.price, c.currency)} · {c.availableSeats}{' '}
                  seats left
                </option>
              ))}
            </select>
          </label>
        </section>
      ))}
      <label className="block">
        Passengers
        <select className={field} value={count} onChange={(e) => setCount(Number(e.target.value))}>
          {Array.from({ length: MAX_PASSENGERS }, (_, i) => (
            <option key={i}>{i + 1}</option>
          ))}
        </select>
      </label>
      <p>
        Include at least one adult. Each adult can travel with one infant. Infants pay 10% and share a seat.
        Extra bags are charged on each flight.
      </p>
      {Array.from({ length: count }, (_, i) => (
        <fieldset key={i} className={panel}>
          <legend className="font-semibold">Passenger {i + 1}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              First name
              <input className={field} required maxLength={50} name={'first' + i} />
            </label>
            <label>
              Last name
              <input className={field} required maxLength={50} name={'last' + i} />
            </label>
            <label>
              Date of birth
              <input className={field} type="date" required name={'dob' + i} />
            </label>
            <label>
              Age at departure
              <select className={field} name={'type' + i} defaultValue={initialTypes[i] ?? 'ADULT'}>
                <option value="ADULT">Adult (12+)</option>
                <option value="CHILD">Child (2–11)</option>
                <option value="INFANT">Infant (under 2)</option>
              </select>
            </label>
            <label>
              Passport or ID number
              <input className={field} autoComplete="off" required maxLength={30} name={'doc' + i} />
            </label>
            <label>
              Extra bags
              <input className={field} required type="number" min={0} defaultValue={0} name={'bags' + i} />
            </label>
          </div>
        </fieldset>
      ))}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button disabled={busy} className={button}>
        {busy ? 'Preparing booking…' : 'Review price and policies'}
      </button>
    </form>
  );
}
