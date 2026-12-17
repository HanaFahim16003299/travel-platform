// Flight data helpers: Mohamed Elhamy (FL1)

import { api } from '@/lib/api';
import type {
  Airline,
  Airport,
  Flight,
  FlightSearchParams,
  FlightSearchResult,
} from '@/types/flight';

const FLIGHT_BOOKING_ROUTE = '/flights';

export async function searchFlights(params: FlightSearchParams): Promise<FlightSearchResult> {
  const query = new URLSearchParams();

  query.set('departureAirportId', params.departureAirportId);
  query.set('arrivalAirportId', params.arrivalAirportId);

  const optionalStrings: Array<[keyof FlightSearchParams, string]> = [
    ['departureDate', 'departureDate'],
    ['departureTimeZone', 'departureTimeZone'],
    ['returnDate', 'returnDate'],
    ['returnTimeZone', 'returnTimeZone'],
    ['cabinClass', 'cabinClass'],
    ['sortBy', 'sortBy'],
    ['order', 'order'],
  ];
  for (const [key, backendKey] of optionalStrings) {
    const value = params[key];
    if (typeof value === 'string' && value) query.set(backendKey, value);
  }

  const optionalNumbers: Array<[keyof FlightSearchParams, string]> = [
    ['adultCount', 'adultCount'],
    ['childCount', 'childCount'],
    ['infantCount', 'infantCount'],
    ['minPrice', 'minPrice'],
    ['maxPrice', 'maxPrice'],
    ['page', 'page'],
    ['limit', 'limit'],
  ];
  for (const [key, backendKey] of optionalNumbers) {
    const value = params[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      query.set(backendKey, String(value));
    }
  }

  return api<FlightSearchResult>(`/flights/search?${query.toString()}`, { cache: 'no-store' });
}

export async function getFlight(id: string): Promise<Flight> {
  return api<Flight>(`/flights/${encodeURIComponent(id)}`, { cache: 'no-store' });
}

export async function getAirport(id: string): Promise<Airport> {
  return api<Airport>(`/airports/${encodeURIComponent(id)}`, { cache: 'no-store' });
}

export async function getAirline(id: string): Promise<Airline> {
  return api<Airline>(`/airlines/${encodeURIComponent(id)}`, { cache: 'no-store' });
}

export function durationLabel(departure: string | Date, arrival: string | Date): string {
  const start = typeof departure === 'string' ? new Date(departure) : departure;
  const end = typeof arrival === 'string' ? new Date(arrival) : arrival;
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';

  const minutes = Math.floor((end.getTime() - start.getTime()) / 60_000);
  if (minutes < 0) return '';

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes}m`;
  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`;
}

export function buildSearchHref(
  params: Record<string, string | number | undefined | null>,
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value));
    }
  }
  const text = query.toString();
  return text ? `/flights?${text}` : '/flights';
}

export interface BookingLinkOptions {
  cabinId?: string;
  // Round trip (FL1 + FL2): the booking page books both flights as one booking.
  returnFlightId?: string;
  returnCabinId?: string;
  adults?: number;
  children?: number;
  infants?: number;
}

export function bookingHref(flightId: string, options: BookingLinkOptions): string {
  const query = new URLSearchParams();
  if (options.cabinId) query.set('cabinId', options.cabinId);
  if (options.returnFlightId) query.set('returnFlightId', options.returnFlightId);
  if (options.returnFlightId && options.returnCabinId) {
    query.set('returnCabinId', options.returnCabinId);
  }
  if (options.adults !== undefined) query.set('adults', String(options.adults));
  if (options.children !== undefined) query.set('children', String(options.children));
  if (options.infants !== undefined) query.set('infants', String(options.infants));

  return `${FLIGHT_BOOKING_ROUTE}/${encodeURIComponent(flightId)}/book?${query.toString()}`;
}

// The cabin of a flight that matches the class chosen in the search, if any.
export function cabinIdForClass(flight: Flight, cabinClass: string | undefined): string | undefined {
  if (!cabinClass) return undefined;
  return flight.cabins.find((cabin) => cabin.cabinClass === cabinClass)?._id;
}
