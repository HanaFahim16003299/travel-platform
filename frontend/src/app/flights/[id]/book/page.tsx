import { notFound } from 'next/navigation';
import { serverApi } from '@/lib/server-api';
import { wrap, validId, passengerTypesFromQuery } from '@/components/booking/shared';
import Passengers, { type Flight } from '@/components/booking/Passengers';
export default async function Book({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    cabinId?: string;
    returnFlightId?: string;
    returnCabinId?: string;
    adults?: string;
    children?: string;
    infants?: string;
  }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { cabinId, returnFlightId, returnCabinId } = query;
  if (
    !validId(id) ||
    [cabinId, returnFlightId, returnCabinId].some(
      (v) => v !== undefined && (typeof v !== 'string' || !validId(v)),
    ) ||
    (returnCabinId && !returnFlightId)
  )
    notFound();
  const back = new URLSearchParams();
  for (const key of ['cabinId', 'returnFlightId', 'returnCabinId', 'adults', 'children', 'infants'] as const) {
    const value = query[key];
    if (typeof value === 'string' && value) back.set(key, value);
  }
  // Where to come back to after logging in (serverApi sends guests to /login?next=path).
  const path = '/flights/' + id + '/book?' + back;
  await serverApi('/flight-bookings?limit=1', path);
  const flights = await Promise.all(
    (returnFlightId ? [id, returnFlightId] : [id]).map((f) => serverApi<Flight>('/flights/' + f, path)),
  );
  return (
    <div className={wrap}>
      <h1 className="text-3xl font-bold">Book your flight</h1>
      <Passengers
        flights={flights}
        selected={[cabinId, returnCabinId]}
        initialTypes={passengerTypesFromQuery(query)}
      />
    </div>
  );
}
