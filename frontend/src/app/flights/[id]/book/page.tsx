import { notFound } from 'next/navigation';
import { serverApi } from '@/lib/server-api';
import { wrap, validId } from '@/components/booking/shared';
import Passengers, { type Flight } from '@/components/booking/Passengers';
export default async function Book({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cabinId?: string; returnFlightId?: string; returnCabinId?: string }>;
}) {
  const { id } = await params;
  const { cabinId, returnFlightId, returnCabinId } = await searchParams;
  if (
    !validId(id) ||
    [cabinId, returnFlightId, returnCabinId].some(
      (v) => v !== undefined && (typeof v !== 'string' || !validId(v)),
    ) ||
    (returnCabinId && !returnFlightId)
  )
    notFound();
  const query = new URLSearchParams();
  if (cabinId) query.set('cabinId', cabinId);
  if (returnFlightId) query.set('returnFlightId', returnFlightId);
  if (returnCabinId) query.set('returnCabinId', returnCabinId);
  const path = '/flights/' + id + '/book?' + query;
  await serverApi('/flight-bookings?limit=1', path);
  const flights = await Promise.all(
    (returnFlightId ? [id, returnFlightId] : [id]).map((f) => serverApi<Flight>('/flights/' + f, path)),
  );
  return (
    <div className={wrap}>
      <h1 className="text-3xl font-bold">Book your flight</h1>
      <Passengers flights={flights} selected={[cabinId, returnCabinId]} />
    </div>
  );
}
