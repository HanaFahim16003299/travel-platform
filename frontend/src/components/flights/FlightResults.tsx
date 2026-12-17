// Flight search results: Mohamed Elhamy (FL1)
import { FlightCard } from '@/components/flights/FlightCard';
import { EmptyState } from '@/components/ui/EmptyState';
// PageLinks, not the client Pagination: this is a Server Component and a function
// prop (getHref) cannot be passed into a Client Component.
import { PageLinks } from '@/components/ui/PageLinks';
import type { Airline, Airport, Flight, FlightMeta } from '@/types/flight';

interface FlightResultsProps {
  flights: Flight[];
  meta: FlightMeta;
  title?: string;
  airlines: Map<string, Airline>;
  airports: Map<string, Airport>;
  fallbackDeparture: Airport;
  fallbackArrival: Airport;
  getHref: (page: number) => string;
  cabin?: string;
  adults: number;
  childCount: number;
  infants: number;
  // Round trip: how to pick a flight from this list, and which one is picked.
  getSelectHref?: (flightId: string) => string;
  selectLabel?: string;
  selectedId?: string;
}

export function FlightResults({
  flights,
  meta,
  title,
  airlines,
  airports,
  fallbackDeparture,
  fallbackArrival,
  getHref,
  cabin,
  adults,
  childCount,
  infants,
  getSelectHref,
  selectLabel,
  selectedId,
}: FlightResultsProps) {
  if (meta.total === 0) {
    return (
      <EmptyState
        title="No flights found"
        message="Try other dates or airports."
      />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      {title && <h2 className="text-xl font-semibold">{title}</h2>}
      {flights.length === 0 ? (
        <EmptyState
          title="This page is empty"
          message="There are no flights on this page."
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {flights.map((flight) => {
            const airlineId =
              typeof flight.airlineId === 'string' ? flight.airlineId : flight.airlineId._id;
            const departureAirport =
              airports.get(String(flight.departureAirportId)) ?? fallbackDeparture;
            const arrivalAirport =
              airports.get(String(flight.arrivalAirportId)) ?? fallbackArrival;

            return (
              <li key={flight._id}>
                <FlightCard
                  flight={flight}
                  airline={airlines.get(airlineId)}
                  departureAirport={departureAirport}
                  arrivalAirport={arrivalAirport}
                  cabin={cabin}
                  adults={adults}
                  childCount={childCount}
                  infants={infants}
                  selectHref={getSelectHref?.(flight._id)}
                  selectLabel={selectLabel}
                  selected={flight._id === selectedId}
                />
              </li>
            );
          })}
        </ul>
      )}
      <PageLinks page={meta.page} totalPages={meta.totalPages} getHref={getHref} />
    </section>
  );
}
