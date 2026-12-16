// API calls for the airline moderator dashboard: Hana Tarek (Milestone 2, MA)
import { api } from '@/lib/api';

const id = (value: string) => encodeURIComponent(value);

export interface BaggagePolicy {
  carryOnBags: number;
  checkedBags: number;
  checkedBagWeightKg: number;
  carryOnWeightKg?: number;
  extraBagPrice?: number;
  maxExtraBags: number;
}

export interface AirlineCancellationTier {
  daysBefore: number;
  refundPercent: number;
}

export interface CancellationPolicy {
  refundable: boolean;
  cancellationFee: number;
  cancellationDeadlineHours: number;
  refundPercentage: number;
  tiers: AirlineCancellationTier[];
}

export interface ModeratorAirline {
  _id: string;
  name: string;
  code: string;
  description?: string;
  logo?: string;
  country?: string;
  baggagePolicy: BaggagePolicy;
  cancellationPolicy: CancellationPolicy;
  isActive: boolean;
}

export type UpdateAirlineInput = Partial<Pick<ModeratorAirline, 'name' | 'code' | 'description' | 'country'>>;

export function getAirline(airlineId: string) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}`);
}

export function updateAirline(airlineId: string, input: UpdateAirlineInput) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}`, { method: 'PATCH', json: input });
}

export function updateBaggagePolicy(airlineId: string, input: Partial<BaggagePolicy>) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}/baggage-policy`, { method: 'PUT', json: input });
}

export function updateCancellationPolicy(airlineId: string, input: Partial<CancellationPolicy>) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}/cancellation-policy`, { method: 'PUT', json: input });
}
export function deleteAirlineLogo(airlineId: string) {
  return api<ModeratorAirline>(`/airlines/${id(airlineId)}/logo`, { method: 'DELETE' });
}
// ---------- Flights (Task 82) ----------
import type { Paginated } from '@/lib/api';

export type FlightStatus = 'scheduled' | 'cancelled' | 'departed';
export type CabinClass = 'economy' | 'premium_economy' | 'business' | 'first';
export const CABIN_CLASSES: { value: CabinClass; label: string }[] = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium_economy', label: 'Premium economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First' },
];

export interface FlightCabin {
  _id: string;
  cabinClass: CabinClass;
  capacity: number;
  availableSeats: number;
  price: number;
  currency: string;
  freeCheckedBags?: number;
  checkedBagWeightKg?: number;
}

export interface ModeratorFlight {
  _id: string;
  airlineId: string;
  flightNumber: string;
  departureAirportId: string;
  arrivalAirportId: string;
  departureTime: string; // UTC, ISO text
  arrivalTime: string; // UTC, ISO text
  status: FlightStatus;
  cabins: FlightCabin[];
}

export interface CabinInput {
  cabinClass: CabinClass;
  capacity: number;
  price: number;
  freeCheckedBags: number;
  checkedBagWeightKg: number;
}

export interface FlightInput {
  airlineId: string;
  flightNumber: string;
  departureAirportId: string;
  arrivalAirportId: string;
  /** Local time of the departure airport, "YYYY-MM-DDTHH:mm" (no offset). */
  departureTime: string;
  /** Local time of the arrival airport, "YYYY-MM-DDTHH:mm" (no offset). */
  arrivalTime: string;
  cabins: CabinInput[];
}

export interface Airport {
  _id: string;
  iataCode: string;
  name: string;
  cityName: string;
  timeZone: string;
}

export function listAirlineFlights(airlineId: string, params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return api<Paginated<ModeratorFlight>>(`/airlines/${id(airlineId)}/flights${qs ? `?${qs}` : ''}`);
}

export function createFlight(input: FlightInput) {
  return api<ModeratorFlight>('/flights', { method: 'POST', json: input });
}

export function updateFlight(flightId: string, input: Partial<Omit<FlightInput, 'cabins' | 'airlineId'>>) {
  return api<ModeratorFlight>(`/flights/${id(flightId)}`, { method: 'PATCH', json: input });
}

export function cancelFlight(flightId: string) {
  return api<ModeratorFlight>(`/flights/${id(flightId)}/cancel`, { method: 'POST' });
}

/** The reference list is small (the course's official airports), so it is loaded once, whole. */
export function listAirports() {
  return api<Paginated<Airport>>('/airports?limit=100');
}

// ---------- Airport-local time helpers (FLT-03) ----------

function partsIn(utcIso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(utcIso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') };
}

/** UTC time → the value for <input type="datetime-local">, in the airport's own time. */
export function toAirportInput(utcIso: string, timeZone: string): string {
  const p = partsIn(utcIso, timeZone);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** UTC time → "15 Jan, 10:30" in the airport's own time. */
export function formatAirportTime(utcIso: string, timeZone: string): string {
  return new Date(utcIso).toLocaleString('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}
// ---------- Cabins (Task 83) ----------

/** GET /flights/:id fills in the airline, so airlineId is an object here. */
export type FlightDetails = Omit<ModeratorFlight, 'airlineId'> & {
  airlineId: { _id: string; name: string; code: string } | string;
};

export function getFlightDetails(flightId: string) {
  return api<FlightDetails>(`/flights/${id(flightId)}`);
}

export function addCabin(flightId: string, input: CabinInput) {
  return api<ModeratorFlight>(`/flights/${id(flightId)}/cabins`, { method: 'POST', json: input });
}

export function updateCabin(flightId: string, cabinId: string, input: Partial<CabinInput>) {
  return api<ModeratorFlight>(`/flights/${id(flightId)}/cabins/${id(cabinId)}`, { method: 'PATCH', json: input });
}

/** Seats already sold in a cabin: the capacity can never go below this. */
export const soldSeats = (cabin: FlightCabin) => cabin.capacity - cabin.availableSeats;
// ---------- Flight bookings (Task 84) ----------

export interface FlightBookingPassenger {
  firstName: string;
  lastName: string;
  type: string; // adult / child / infant
  ticketNumber?: string;
}

export interface FlightBookingView {
  id: string;
  bookingReference: string | null;
  status: 'Confirmed' | 'Cancelled';
  cabin: CabinClass | null;
  seats: number;
  passengers: FlightBookingPassenger[];
}

export function listFlightBookings(flightId: string, params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return api<Paginated<FlightBookingView>>(`/flights/${id(flightId)}/bookings${qs ? `?${qs}` : ''}`);
}

/**
 * The passenger list is a CSV FILE, not JSON, so it is NOT fetched with api() (which calls res.json()).
 * A normal link to this URL lets the browser download it; the login cookie goes along through the /api proxy.
 */
export const passengerExportUrl = (flightId: string) => `/api/flights/${id(flightId)}/passengers/export`;