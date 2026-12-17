// Flight search page: Mohamed Elhamy (FL1)
import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { FlightSearchForm } from '@/components/flights/FlightSearchForm';
import { FlightResults } from '@/components/flights/FlightResults';
import { RoundTripSummary } from '@/components/flights/RoundTripSummary';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError } from '@/lib/api';
import {
  buildSearchHref,
  getAirline,
  getAirport,
  getFlight,
  searchFlights,
} from '@/lib/flights';
import { firstValue, parsePage, parsePositiveInteger } from '@/lib/search-params';
import type {
  Airline,
  Airport,
  CabinClass,
  Flight,
  FlightSort,
  SortOrder,
} from '@/types/flight';

export const metadata: Metadata = {
  title: 'Search flights',
  description: 'Search scheduled flights and compare cabins and prices.',
};

interface SearchValues {
  from: string;
  to: string;
  date: string;
  returnDate: string;
  cabin: CabinClass | '';
  adults: number;
  children: number;
  infants: number;
  minPrice: number | undefined;
  maxPrice: number | undefined;
  sortBy: FlightSort;
  order: SortOrder;
  page: number;
  // Round trip: the flights picked so far (kept in the URL so the page stays shareable).
  outboundId: string;
  returnId: string;
}

const MONGO_ID = /^[a-f\d]{24}$/i;

// A picked flight is usually on the page already; if the user moved to another
// results page, fetch it by id instead.
async function findFlight(id: string, loaded: Flight[]): Promise<Flight | null> {
  if (!id) return null;
  const found = loaded.find((flight) => flight._id === id);
  if (found) return found;
  try {
    return await getFlight(id);
  } catch {
    return null;
  }
}

function positiveNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function SearchSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading flight results</span>
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="rounded-card border border-gray-200 p-5">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="mt-4 h-16 w-full" />
          <Skeleton className="mt-3 h-8 w-1/2" />
        </div>
      ))}
    </div>
  );
}

async function FlightSearchResults({
  values,
  departureAirport,
  arrivalAirport,
}: {
  values: SearchValues;
  departureAirport: Airport;
  arrivalAirport: Airport;
}) {
  const href = (
    targetPage: number,
    selection: { outboundId: string; returnId: string } = values,
  ) =>
    buildSearchHref({
      from: values.from,
      to: values.to,
      date: values.date,
      returnDate: values.returnDate,
      cabin: values.cabin,
      adults: values.adults,
      children: values.children,
      infants: values.infants,
      minPrice: values.minPrice,
      maxPrice: values.maxPrice,
      sortBy: values.sortBy,
      order: values.order,
      page: targetPage > 1 ? targetPage : undefined,
      outboundId: selection.outboundId,
      returnId: selection.returnId,
    });

  let result: Awaited<ReturnType<typeof searchFlights>> | null = null;
  let searchError = '';
  try {
    result = await searchFlights({
      departureAirportId: values.from,
      arrivalAirportId: values.to,
      departureDate: values.date || undefined,
      departureTimeZone: values.date ? departureAirport.timeZone : undefined,
      returnDate: values.returnDate || undefined,
      returnTimeZone: values.returnDate ? arrivalAirport.timeZone : undefined,
      cabinClass: values.cabin || undefined,
      adultCount: values.adults,
      childCount: values.children,
      infantCount: values.infants,
      minPrice: values.minPrice,
      maxPrice: values.maxPrice,
      sortBy: values.sortBy,
      order: values.order,
      page: values.page,
      limit: 10,
    });
  } catch (error) {
    searchError =
      error instanceof ApiError
        ? error.message
        : 'We could not load flights. Please try again.';
  }

  if (searchError || !result) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-card border border-danger-600/30 bg-red-50 px-4 py-10 text-center"
      >
        <p className="text-lg font-semibold text-danger-700">Could not search flights</p>
        <p className="max-w-md text-sm text-gray-700">
          {searchError || 'We could not load flights. Please try again.'}
        </p>
        <Link
          href={href(values.page)}
          className="inline-flex h-9 items-center justify-center rounded-card border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Try again
        </Link>
      </div>
    );
  }

  const flights = [
    ...result.data,
    ...(result.returnFlights ?? []),
  ];
    const airlineIds = Array.from(
      new Set(
        flights
          .map((flight) =>
            typeof flight.airlineId === 'string' ? flight.airlineId : flight.airlineId._id,
          )
          .filter((id): id is string => Boolean(id)),
      ),
    );
    const airportIds = Array.from(
      new Set(
        flights.flatMap((flight) => [
          String(flight.departureAirportId),
          String(flight.arrivalAirportId),
        ]),
      ),
    );

    const [airlineEntries, airportEntries] = await Promise.all([
      Promise.all(
        airlineIds.map(async (id) => {
          try {
            return [id, await getAirline(id)] as const;
          } catch {
            return [id, null] as const;
          }
        }),
      ),
      Promise.all(
        airportIds.map(async (id) => {
          if (id === departureAirport._id) return [id, departureAirport] as const;
          if (id === arrivalAirport._id) return [id, arrivalAirport] as const;
          try {
            return [id, await getAirport(id)] as const;
          } catch {
            return [id, null] as const;
          }
        }),
      ),
    ]);

    const airlines = new Map<string, Airline>(
      airlineEntries
        .filter((entry): entry is readonly [string, Airline] => entry[1] !== null)
        .map((entry) => [entry[0], entry[1]]),
    );
    const airports = new Map<string, Airport>(
      airportEntries
        .filter((entry): entry is readonly [string, Airport] => entry[1] !== null)
        .map((entry) => [entry[0], entry[1]]),
    );

    if (values.returnDate) {
      const [outbound, inbound] = await Promise.all([
        findFlight(values.outboundId, result.data),
        findFlight(values.returnId, result.returnFlights ?? []),
      ]);
      return (
        <div className="flex flex-col gap-8">
          <FlightResults
            flights={result.data}
            meta={result.meta}
            title="Outbound"
            airlines={airlines}
            airports={airports}
            fallbackDeparture={departureAirport}
            fallbackArrival={arrivalAirport}
            getHref={href}
            cabin={values.cabin}
            adults={values.adults}
            childCount={values.children}
            infants={values.infants}
            getSelectHref={(id) => href(values.page, { outboundId: id, returnId: values.returnId })}
            selectLabel="Choose outbound"
            selectedId={outbound?._id}
          />
          <FlightResults
            flights={result.returnFlights ?? []}
            meta={result.returnMeta ?? result.meta}
            title="Return"
            airlines={airlines}
            airports={airports}
            fallbackDeparture={arrivalAirport}
            fallbackArrival={departureAirport}
            getHref={href}
            cabin={values.cabin}
            adults={values.adults}
            childCount={values.children}
            infants={values.infants}
            getSelectHref={(id) => href(values.page, { outboundId: values.outboundId, returnId: id })}
            selectLabel="Choose return"
            selectedId={inbound?._id}
          />
          {/* Last, and sticky: it stays at the bottom of the screen while the user scrolls the lists. */}
          <RoundTripSummary
            outbound={outbound}
            inbound={inbound}
            origin={departureAirport}
            destination={arrivalAirport}
            cabin={values.cabin}
            adults={values.adults}
            childCount={values.children}
            infants={values.infants}
            clearHref={href(values.page, { outboundId: '', returnId: '' })}
          />
        </div>
      );
    }

    return (
      <FlightResults
        flights={result.data}
        meta={result.meta}
        airlines={airlines}
        airports={airports}
        fallbackDeparture={departureAirport}
        fallbackArrival={arrivalAirport}
        getHref={href}
        cabin={values.cabin}
        adults={values.adults}
        childCount={values.children}
        infants={values.infants}
      />
    );
}

export default async function FlightsPage({ searchParams }: PageProps<'/flights'>) {
  const params = await searchParams;
  const from = firstValue(params.from);
  const to = firstValue(params.to);
  const date = firstValue(params.date);
  const returnDate = firstValue(params.returnDate);
  const cabinValue = firstValue(params.cabin);
  const cabin: CabinClass | '' =
    cabinValue === 'economy' ||
    cabinValue === 'premium_economy' ||
    cabinValue === 'business' ||
    cabinValue === 'first'
      ? cabinValue
      : '';
  const sortValue = firstValue(params.sortBy);
  const sortBy: FlightSort =
    sortValue === 'price' || sortValue === 'duration' ? sortValue : 'departureTime';
  const orderValue = firstValue(params.order);
  const order: SortOrder = orderValue === 'desc' ? 'desc' : 'asc';
  const page = parsePage(params.page);
  const adultsText = firstValue(params.adults);
  const adultsValue = parsePositiveInteger(adultsText);
  const adults = adultsText ? adultsValue ?? 0 : 1;
  const childrenText = firstValue(params.children);
  const childrenValue =
    childrenText && /^\d+$/.test(childrenText) ? Number(childrenText) : -1;
  const children = childrenText ? childrenValue : 0;
  const infantsText = firstValue(params.infants);
  const infantsValue =
    infantsText && /^\d+$/.test(infantsText) ? Number(infantsText) : -1;
  const infants = infantsText ? infantsValue : 0;
  const minPriceValue = firstValue(params.minPrice);
  const maxPriceValue = firstValue(params.maxPrice);
  // Ignore anything that is not a MongoDB id instead of failing the whole search.
  const outboundParam = firstValue(params.outboundId);
  const returnParam = firstValue(params.returnId);
  const outboundId = returnDate && MONGO_ID.test(outboundParam) ? outboundParam : '';
  const returnId = returnDate && MONGO_ID.test(returnParam) ? returnParam : '';
  const minPrice = minPriceValue ? positiveNumber(minPriceValue, -1) : undefined;
  const maxPrice = maxPriceValue ? positiveNumber(maxPriceValue, -1) : undefined;

  const values: SearchValues = {
    from,
    to,
    date,
    returnDate,
    cabin,
    adults,
    children,
    infants,
    minPrice: minPrice === -1 ? undefined : minPrice,
    maxPrice: maxPrice === -1 ? undefined : maxPrice,
    sortBy,
    order,
    page,
    outboundId,
    returnId,
  };

  let departureAirport: Airport | null = null;
  let arrivalAirport: Airport | null = null;
  let airportError = '';

  if (adults < 1) {
    airportError = 'At least one adult passenger is required.';
  } else if (adults > 9) {
    airportError = 'Passenger counts cannot exceed 9.';
  } else if (children < 0 || children > 8) {
    airportError = 'Enter a valid number of children from 0 to 8.';
  } else if (infants < 0 || infants > adults) {
    airportError = 'Infants cannot exceed the number of adults.';
  } else if (adults + children + infants > 9) {
    airportError = 'The total passenger count cannot exceed 9.';
  } else if (returnDate && !date) {
    airportError = 'A departure date is required for a round-trip search.';
  } else if (date && returnDate && returnDate < date) {
    airportError = 'Return date cannot be before the departure date.';
  } else if (
    (minPriceValue && (minPrice === -1 || !Number.isFinite(minPrice ?? 0))) ||
    (maxPriceValue && (maxPrice === -1 || !Number.isFinite(maxPrice ?? 0)))
  ) {
    airportError = 'Enter valid non-negative prices.';
  } else if (
    minPrice !== undefined &&
    minPrice !== -1 &&
    maxPrice !== undefined &&
    maxPrice !== -1 &&
    minPrice > maxPrice
  ) {
    airportError = 'Minimum price cannot be above maximum price.';
  }

  if (!airportError && (from || to)) {
    if (!from || !to) {
      airportError = 'Choose both a departure and arrival airport.';
    } else if (from === to) {
      airportError = 'Departure and arrival airports must be different.';
    } else if (!MONGO_ID.test(from) || !MONGO_ID.test(to)) {
      airportError = 'The airport values in the URL are not valid.';
    } else {
      try {
        [departureAirport, arrivalAirport] = await Promise.all([
          getAirport(from),
          getAirport(to),
        ]);
      } catch {
        airportError = 'One of the airports in the URL could not be found.';
      }
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <h1 className="text-3xl font-bold">Search flights</h1>
      <FlightSearchForm
        initialValues={{
          from,
          to,
          date,
          returnDate,
          cabin,
          adults,
          children,
          infants,
          minPrice: values.minPrice,
          maxPrice: values.maxPrice,
          sortBy,
          order,
        }}
        departureAirport={departureAirport}
        arrivalAirport={arrivalAirport}
      />

      {airportError ? (
        <div
          role="alert"
          className="rounded-card border border-danger-600/30 bg-red-50 px-4 py-6 text-center"
        >
          <p className="font-semibold text-danger-700">{airportError}</p>
        </div>
      ) : from && to && departureAirport && arrivalAirport ? (
        <Suspense
          key={`${from}|${to}|${date}|${returnDate}|${cabin}|${adults}|${children}|${infants}|${minPriceValue}|${maxPriceValue}|${sortBy}|${order}|${page}`}
          fallback={<SearchSkeleton />}
        >
          <FlightSearchResults
            values={values}
            departureAirport={departureAirport}
            arrivalAirport={arrivalAirport}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
