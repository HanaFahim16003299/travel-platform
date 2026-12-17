// Hotel booking API calls (HTL-16, HTL-20, HTL-21, HTL-23): Joumana Hozayen (HT2)
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format-date';
import type {
  CancellationQuote,
  FreeRoomsResult,
  HotelBooking,
  HotelReview,
  HotelReviewsPage,
  HotelSummary,
  RoomSelection,
} from '@/types/hotel-booking';
import { truncate } from 'fs';

const enc = encodeURIComponent;

export const MAX_REVIEW_LENGTH = 1000;
// PAY-04: the backend prices every booking in this one currency.
export const PLATFORM_CURRENCY = 'EGP';

export function getHotel(hotelId: string) {
  return api<HotelSummary>(`/hotels/${enc(hotelId)}`, { cache: 'no-store' });
}

// checkOut is the day the guest leaves, so the last night is the night before it.
export function getFreeRooms(hotelId: string, checkIn: string, checkOut: string) {
  return api<FreeRoomsResult>(
    `/hotels/${enc(hotelId)}/rooms/available?startDate=${checkIn}&endDate=${checkOut}&limit=100`,
    { cache: 'no-store' },
  );
}

export function createHotelBooking(body: {
  hotelId: string;
  checkIn: string;
  checkOut: string;
  rooms: RoomSelection[];
}) {
  return api<HotelBooking>('/hotel-bookings', { method: 'POST', json: body });
}

export function getCancellationQuote(bookingId: string) {
  return api<CancellationQuote>(`/hotel-bookings/${enc(bookingId)}/cancellation-quote`, { cache: 'no-store' });
}

export function cancelHotelBooking(bookingId: string) {
  return api<HotelBooking>(`/hotel-bookings/${enc(bookingId)}/cancel`, { method: 'POST' });
}

// ---------- Reviews (HTL-23) ----------

export function createReview(bookingId: string, body: { rating: number; comment?: string }) {
  return api<HotelReview>(`/hotel-bookings/${enc(bookingId)}/review`, { method: 'POST', json: body });
}

export function updateReview(reviewId: string, body: { rating: number; comment?: string }) {
  return api<HotelReview>(`/reviews/${enc(reviewId)}`, { method: 'PATCH', json: body });
}

export function deleteReview(reviewId: string) {
  return api<unknown>(`/reviews/${enc(reviewId)}`, { method: 'DELETE' });
}

export function getHotelReviews(hotelId: string, page = 1) {
  return api<HotelReviewsPage>(`/hotels/${enc(hotelId)}/reviews?page=${page}&limit=100`, { cache: 'no-store' });
}

// ---------- Checkout (S2, Karim) ----------

// TODO(S2): when Karim's checkout page is merged, set CHECKOUT_READY to true and make
// checkoutHref return his URL for a hotel booking (ask him for the exact path).
export const CHECKOUT_READY = true;
export function checkoutHref(bookingId: string): string {
  return `/checkout/hotel/${enc(bookingId)}`;
}

// ---------- Small helpers ----------

// The hotel of a booking, whether it came populated or as a plain id.
export function bookingHotel(booking: HotelBooking) {
  const hotel = booking.hotelId;
  if (hotel && typeof hotel === 'object') return hotel;
  return { _id: typeof hotel === 'string' ? hotel : '', name: 'Hotel no longer available', address: '', images: [] };
}

// "20 Dec 2026 → 23 Dec 2026"
export function stayDates(booking: Pick<HotelBooking, 'checkIn' | 'checkOut'>) {
  return `${formatDate(booking.checkIn)} → ${formatDate(booking.checkOut)}`;
}

// HTL-21: a booking can be cancelled only before check-in (the backend checks this too).
export function isBeforeCheckIn(booking: Pick<HotelBooking, 'checkIn'>): boolean {
  return new Date(booking.checkIn).getTime() > Date.now();
}

// "2026-12-20" for today in UTC, the format of <input type="date">.
export function todayInput(): string {
  return new Date().toISOString().slice(0, 10);
}

// Nights between two "YYYY-MM-DD" dates (0 if the order is wrong).
export function nightsBetween(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / 86_400_000);
}
