// Flight cabin table: Mohamed Elhamy (FL1)
import Link from 'next/link';
import { bookingHref } from '@/lib/flights';
import { formatMoney } from '@/lib/itinerary-format';
import type { FlightCabin, FlightStatus } from '@/types/flight';

interface CabinTableProps {
  cabins: FlightCabin[];
  flightId: string;
  flightStatus: FlightStatus;
  adults: number;
  childCount: number;
  infants: number;
  selectedCabin?: string;
}

function cabinLabel(cabinClass: FlightCabin['cabinClass']): string {
  return cabinClass === 'premium_economy'
    ? 'Premium economy'
    : cabinClass.charAt(0).toUpperCase() + cabinClass.slice(1);
}

export function CabinTable({
  cabins,
  flightId,
  flightStatus,
  adults,
  childCount,
  infants,
  selectedCabin,
}: CabinTableProps) {
  if (cabins.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-gray-300 px-4 py-8 text-center text-muted-500">
        No cabins are available for this flight.
      </div>
    );
  }

  const seatedPartySize = adults + childCount;

  return (
    <div className="overflow-x-auto rounded-card border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200 text-left">
        <thead className="bg-gray-50">
          <tr>
            <th scope="col" className="px-4 py-3 text-sm font-semibold">Cabin</th>
            <th scope="col" className="px-4 py-3 text-sm font-semibold">Price</th>
            <th scope="col" className="px-4 py-3 text-sm font-semibold">Seats left</th>
            <th scope="col" className="px-4 py-3 text-sm font-semibold">Free checked bags</th>
            <th scope="col" className="px-4 py-3 text-sm font-semibold">Bag weight</th>
            <th scope="col" className="px-4 py-3 text-sm font-semibold">
              <span className="sr-only">Booking</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {cabins.map((cabin) => {
            const unavailable =
              flightStatus !== 'scheduled' ||
              cabin.availableSeats === 0 ||
              seatedPartySize > cabin.availableSeats;
            const reason =
              flightStatus !== 'scheduled' ? 'Not bookable' : 'Not enough seats';

            return (
              <tr
                key={cabin._id}
                className={selectedCabin === cabin.cabinClass ? 'bg-primary-50' : undefined}
              >
                <td className="whitespace-nowrap px-4 py-4 font-medium">
                  {cabinLabel(cabin.cabinClass)}
                </td>
                <td className="whitespace-nowrap px-4 py-4">
                  {formatMoney(cabin.price, cabin.currency)}
                </td>
                <td className="whitespace-nowrap px-4 py-4">{cabin.availableSeats}</td>
                <td className="whitespace-nowrap px-4 py-4">
                  {cabin.freeCheckedBags ?? 'Not specified'}
                </td>
                <td className="whitespace-nowrap px-4 py-4">
                  {cabin.checkedBagWeightKg !== undefined
                    ? `${cabin.checkedBagWeightKg} kg`
                    : 'Not specified'}
                </td>
                <td className="px-4 py-3 text-right">
                  {unavailable ? (
                    <span
                      className="inline-flex h-10 items-center justify-center rounded-card border border-gray-300 px-3 text-sm text-muted-500"
                      aria-disabled="true"
                    >
                      {reason}
                    </span>
                  ) : (
                    <Link
                      href={bookingHref(flightId, {
                        cabinId: cabin._id,
                        adults,
                        children: childCount,
                        infants,
                      })}
                      className="inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-3 text-sm font-medium text-white hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                    >
                      Book this cabin
                    </Link>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
