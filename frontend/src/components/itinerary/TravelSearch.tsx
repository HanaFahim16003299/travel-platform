'use client';
// Find flights and hotels from inside an itinerary: Habiba Karim (IT3, ITN-25, ITN-26)
//
// The backend does the hard part: it takes the dates and the city from the itinerary itself
// (hotel stay = one city group; flights = to the city of day 1) and runs the same searches
// as the Hotels and Flights pages. This component only asks and shows the answer.
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { FlightCard } from '@/components/flights/FlightCard';
import { HotelPhoto } from '@/components/hotels/HotelPhoto';
import { SelectField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { api, type Paginated } from '@/lib/api';
import { buildSearchHref, getAirport } from '@/lib/flights';
import { formatDate } from '@/lib/format-date';
import { cityLabel, errorMessage, formatMoney } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import type { Airport, CabinClass, Flight } from '@/types/flight';
import type { CityGroup } from '@/types/itinerary';
import type { ItineraryFlightResults, ItineraryHotelResults } from '@/types/itinerary-travel';

interface TravelSearchProps {
  itineraryId: string;
  groups: CityGroup[];
  cityNames: Map<string, string>;
}

type Tab = 'hotels' | 'flights';

const HOTEL_SORTS = [
  { value: 'price:asc', label: 'Price: low to high' },
  { value: 'price:desc', label: 'Price: high to low' },
  { value: 'rating:desc', label: 'Guest rating: high to low' },
  { value: 'rating:asc', label: 'Guest rating: low to high' },
];

const CABINS: { value: CabinClass; label: string }[] = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium_economy', label: 'Premium economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First' },
];

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// The backend rejects a whole number outside the range, so check here for a quicker message.
function wholeNumber(text: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value >= min && value <= max ? value : null;
}

export function TravelSearch({ itineraryId, groups, cityNames }: TravelSearchProps) {
  const [tab, setTab] = useState<Tab>('hotels');

  if (groups.length === 0) {
    return (
      <section aria-labelledby="travel-heading" className="flex flex-col gap-3">
        <h2 id="travel-heading" className="text-xl font-semibold">
          Find flights and hotels
        </h2>
        <p className="text-muted-500">Add at least one day to your itinerary, then search for flights and hotels here.</p>
      </section>
    );
  }

  const tabClasses = (active: boolean) =>
    `rounded-card px-4 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 ${
      active ? 'bg-primary-600 text-white' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
    }`;

  return (
    <section aria-labelledby="travel-heading" className="flex flex-col gap-4">
      <h2 id="travel-heading" className="text-xl font-semibold">
        Find flights and hotels
      </h2>
      <p className="text-muted-500">The dates come from your itinerary, so you do not have to type them again.</p>

      <div className="flex gap-2" role="group" aria-label="Search for">
        <button type="button" aria-pressed={tab === 'hotels'} className={tabClasses(tab === 'hotels')} onClick={() => setTab('hotels')}>
          Hotels
        </button>
        <button type="button" aria-pressed={tab === 'flights'} className={tabClasses(tab === 'flights')} onClick={() => setTab('flights')}>
          Flights
        </button>
      </div>

      {tab === 'hotels' ? (
        <HotelsSearch itineraryId={itineraryId} groups={groups} cityNames={cityNames} />
      ) : (
        <FlightsSearch itineraryId={itineraryId} />
      )}
    </section>
  );
}

// ------------------------------------------------------------------ hotels (ITN-25)

function HotelsSearch({ itineraryId, groups, cityNames }: TravelSearchProps) {
  const [group, setGroup] = useState('1');
  const [guests, setGuests] = useState('1');
  const [rooms, setRooms] = useState('1');
  const [sort, setSort] = useState(HOTEL_SORTS[0].value);
  const [errors, setErrors] = useState<{ guests?: string; rooms?: string }>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ItineraryHotelResults | null>(null);

  async function search(page: number) {
    const guestCount = wholeNumber(guests, 1, 20);
    const roomCount = wholeNumber(rooms, 1, 10);
    const found = {
      guests: guestCount ? undefined : 'Enter 1 to 20 guests.',
      rooms: roomCount ? undefined : 'Enter 1 to 10 rooms.',
    };
    setErrors(found);
    if (found.guests || found.rooms || !guestCount || !roomCount) return;

    const [sortBy, order] = sort.split(':');
    const query = new URLSearchParams({
      group,
      guests: String(guestCount),
      rooms: String(roomCount),
      sort: sortBy,
      order,
      page: String(page),
      limit: '10',
    });
    setLoading(true);
    setError('');
    try {
      setResults(await api<ItineraryHotelResults>(`/itineraries/${itineraryId}/hotels?${query}`, { cache: 'no-store' }));
    } catch (caught) {
      setResults(null);
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void search(1);
  }

  const stay = results ? `${formatDate(results.group.checkIn)} – ${formatDate(results.group.checkOut)}` : '';

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-card border border-gray-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField label="City stay" value={group} onChange={(event) => setGroup(event.target.value)}>
          {groups.map((item, index) => (
            <option key={`${item.cityId}-${item.fromDay}`} value={index + 1}>
              {cityLabel(cityNames, item.cityId)} · {item.fromDay === item.toDay ? `day ${item.fromDay}` : `days ${item.fromDay}–${item.toDay}`}
            </option>
          ))}
        </SelectField>
        <Input label="Guests" type="number" min={1} max={20} value={guests} onChange={(event) => setGuests(event.target.value)} error={errors.guests} />
        <Input label="Rooms" type="number" min={1} max={10} value={rooms} onChange={(event) => setRooms(event.target.value)} error={errors.rooms} />
        <SelectField label="Sort by" value={sort} onChange={(event) => setSort(event.target.value)}>
          {HOTEL_SORTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
        <div className="sm:col-span-2 lg:col-span-4">
          <Button type="submit" isLoading={loading}>
            Search hotels
          </Button>
        </div>
      </form>

      {error && (
        <p role="alert" className="rounded-card bg-red-50 p-4 text-danger-600">
          {error}
        </p>
      )}

      {results && (
        <>
          <p className="text-sm text-muted-500">
            {pluralize(results.meta.total, 'hotel')} for {stay}
          </p>
          {results.data.length === 0 ? (
            <EmptyState title="No hotels found" message="Try fewer rooms or guests, or a different city stay." />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {results.data.map((hotel) => (
                <li key={hotel.hotelId} className="overflow-hidden rounded-card border border-gray-200 bg-white">
                  {hotel.images?.[0] && <HotelPhoto src={hotel.images[0]} name={hotel.name} />}
                  <div className="flex flex-col gap-1 p-4">
                    <h3 className="text-lg font-semibold wrap-break-word">{hotel.name}</h3>
                    <p className="text-sm text-muted-500">{hotel.address}</p>
                    <p className="text-sm">
                      {hotel.starRating ? `${hotel.starRating}-star · ` : ''}
                      {hotel.reviewCount ? `${hotel.averageRating.toFixed(1)}/5 (${pluralize(hotel.reviewCount, 'review')})` : 'No reviews yet'}
                    </p>
                    <p className="text-sm">{pluralize(hotel.freeRooms, 'room')} available</p>
                    <p className="font-bold">From {formatMoney(hotel.minPricePerNight, PLATFORM_CURRENCY)} / night</p>
                    <Link
                      className="mt-1 text-primary-600 underline"
                      href={`/hotels/${hotel.hotelId}?startDate=${results.group.checkIn}&endDate=${results.group.checkOut}`}
                    >
                      View hotel and book
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {results.meta.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3">
              <Button variant="secondary" disabled={loading || results.meta.page <= 1} onClick={() => void search(results.meta.page - 1)}>
                Previous
              </Button>
              <p className="text-sm text-muted-500">
                Page {results.meta.page} of {results.meta.totalPages}
              </p>
              <Button variant="secondary" disabled={loading || results.meta.page >= results.meta.totalPages} onClick={() => void search(results.meta.page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ flights (ITN-26)

interface AirportOption {
  _id: string;
  iataCode: string;
  name: string;
  cityName?: string;
}

interface FlightView {
  response: ItineraryFlightResults;
  origin: Airport;
  destinations: Map<string, Airport>;
  cabin: CabinClass | '';
  adults: number;
  children: number;
  infants: number;
}

function FlightsSearch({ itineraryId }: { itineraryId: string }) {
  const [airports, setAirports] = useState<AirportOption[] | null>(null);
  const [airportError, setAirportError] = useState('');
  const [form, setForm] = useState({
    origin: '',
    tripType: 'round-trip',
    departureDate: '',
    returnDate: '',
    adults: '1',
    children: '0',
    infants: '0',
    cabin: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<FlightView | null>(null);

  const set = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));

  // The airport list is only fetched when the person opens this tab (an event, not an effect).
  async function loadAirports() {
    if (airports) return;
    try {
      // Some backends cap the page size and some reject the parameter: try the big page first.
      let result: Paginated<AirportOption> | AirportOption[];
      try {
        result = await api<Paginated<AirportOption> | AirportOption[]>('/airports?limit=100');
      } catch {
        result = await api<Paginated<AirportOption> | AirportOption[]>('/airports');
      }
      const list = Array.isArray(result) ? result : result.data;
      setAirports([...list].sort((a, b) => a.iataCode.localeCompare(b.iataCode)));
    } catch (caught) {
      setAirportError(errorMessage(caught));
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const adults = wholeNumber(form.adults, 1, 9);
    const children = wholeNumber(form.children, 0, 9);
    const infants = wholeNumber(form.infants, 0, 9);
    const found: Record<string, string> = {};
    if (!form.origin) found.origin = 'Choose the airport you fly from.';
    if (form.departureDate && !DATE_PATTERN.test(form.departureDate)) found.departureDate = 'Enter a valid date.';
    if (form.returnDate && !DATE_PATTERN.test(form.returnDate)) found.returnDate = 'Enter a valid date.';
    if (adults === null) found.adults = 'Enter 1 to 9 adults.';
    if (children === null) found.children = 'Enter 0 to 9 children.';
    if (infants === null) found.infants = 'Enter 0 to 9 infants.';
    setErrors(found);
    if (Object.keys(found).length > 0 || adults === null || children === null || infants === null) return;

    // Empty dates are left out on purpose: the backend then uses the first and last day of the itinerary.
    const query = new URLSearchParams({
      originAirportId: form.origin,
      tripType: form.tripType,
      adults: String(adults),
      children: String(children),
      infants: String(infants),
    });
    if (form.departureDate) query.set('departureDate', form.departureDate);
    if (form.tripType === 'round-trip' && form.returnDate) query.set('returnDate', form.returnDate);
    if (form.cabin) query.set('cabinClass', form.cabin);

    setLoading(true);
    setError('');
    try {
      const response = await api<ItineraryFlightResults>(`/itineraries/${itineraryId}/flights?${query}`, { cache: 'no-store' });
      // The flight cards need the airport details (names and time zones).
      const ids = [form.origin, ...response.airports.map((entry) => entry.destinationAirportId)];
      const loaded = await Promise.all([...new Set(ids)].map((id) => getAirport(id)));
      const byId = new Map(loaded.map((airport) => [airport._id, airport]));
      setView({
        response,
        origin: byId.get(form.origin)!,
        destinations: byId,
        cabin: (form.cabin as CabinClass) || '',
        adults,
        children,
        infants,
      });
    } catch (caught) {
      setView(null);
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  const isRoundTrip = form.tripType === 'round-trip';

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-card border border-gray-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField
          label="Fly from"
          value={form.origin}
          onFocus={() => void loadAirports()}
          onChange={(event) => set('origin', event.target.value)}
          error={errors.origin ?? (airportError || undefined)}
          hint={airports ? undefined : 'Open the list to load airports.'}
        >
          <option value="">{airports ? 'Choose an airport' : 'Loading airports…'}</option>
          {airports?.map((airport) => (
            <option key={airport._id} value={airport._id}>
              {airport.iataCode} · {airport.name}
              {airport.cityName ? `, ${airport.cityName}` : ''}
            </option>
          ))}
        </SelectField>
        <SelectField label="Trip" value={form.tripType} onChange={(event) => set('tripType', event.target.value)}>
          <option value="round-trip">Round trip</option>
          <option value="one-way">One way</option>
        </SelectField>
        <Input
          label="Departure date"
          type="date"
          value={form.departureDate}
          onChange={(event) => set('departureDate', event.target.value)}
          error={errors.departureDate}
          hint="Empty: the first day of your itinerary"
        />
        {isRoundTrip && (
          <Input
            label="Return date"
            type="date"
            value={form.returnDate}
            onChange={(event) => set('returnDate', event.target.value)}
            error={errors.returnDate}
            hint="Empty: the last day of your itinerary"
          />
        )}
        <Input label="Adults" type="number" min={1} max={9} value={form.adults} onChange={(event) => set('adults', event.target.value)} error={errors.adults} />
        <Input label="Children" type="number" min={0} max={9} value={form.children} onChange={(event) => set('children', event.target.value)} error={errors.children} />
        <Input label="Infants" type="number" min={0} max={9} value={form.infants} onChange={(event) => set('infants', event.target.value)} error={errors.infants} />
        <SelectField label="Cabin" value={form.cabin} onChange={(event) => set('cabin', event.target.value)}>
          <option value="">Any cabin</option>
          {CABINS.map((cabin) => (
            <option key={cabin.value} value={cabin.value}>
              {cabin.label}
            </option>
          ))}
        </SelectField>
        <div className="sm:col-span-2 lg:col-span-4">
          <Button type="submit" isLoading={loading} onClick={() => void loadAirports()}>
            Search flights
          </Button>
        </div>
      </form>

      {error && (
        <p role="alert" className="rounded-card bg-red-50 p-4 text-danger-600">
          {error}
        </p>
      )}

      {view && <FlightResultsView view={view} />}
    </div>
  );
}

function FlightList({ flights, from, to, view }: { flights: Flight[]; from: Airport; to: Airport; view: FlightView }) {
  return (
    <ul className="flex flex-col gap-3">
      {flights.map((flight) => (
        <li key={flight._id}>
          <FlightCard
            flight={flight}
            departureAirport={from}
            arrivalAirport={to}
            cabin={view.cabin || undefined}
            adults={view.adults}
            childCount={view.children}
            infants={view.infants}
          />
        </li>
      ))}
    </ul>
  );
}

function FlightResultsView({ view }: { view: FlightView }) {
  const { response, origin, destinations } = view;
  return (
    <div className="flex flex-col gap-6">
      {response.airports.map((entry) => {
        const destination = destinations.get(entry.destinationAirportId);
        if (!destination) return null;
        const returns = entry.returnFlights ?? [];
        const full = buildSearchHref({
          from: origin._id,
          to: destination._id,
          date: response.departureDate,
          returnDate: response.returnDate ?? undefined,
          adults: view.adults,
          children: view.children,
          infants: view.infants,
        });
        return (
          <section key={entry.destinationAirportId} className="flex flex-col gap-3">
            <h3 className="text-lg font-semibold wrap-break-word">
              {origin.iataCode} → {destination.iataCode} · {destination.name}
            </h3>
            {entry.data.length === 0 ? (
              <p className="text-muted-500">No flights found for these dates.</p>
            ) : (
              <FlightList flights={entry.data} from={origin} to={destination} view={view} />
            )}
            {response.tripType === 'round-trip' && (
              <>
                <h4 className="font-semibold">
                  Return: {destination.iataCode} → {origin.iataCode}
                </h4>
                {returns.length === 0 ? (
                  <p className="text-muted-500">No return flights found for these dates.</p>
                ) : (
                  <FlightList flights={returns} from={destination} to={origin} view={view} />
                )}
              </>
            )}
            <Link href={full} className="w-fit text-primary-600 underline">
              Open the full flight search for this route
            </Link>
          </section>
        );
      })}
    </div>
  );
}
