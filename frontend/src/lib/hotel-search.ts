import { api, type Paginated } from '@/lib/api';
import type { HotelSummary, FreeRoomsResult } from '@/types/hotel-booking';
export interface HotelDetails extends HotelSummary {
  starRating?: number; averageRating: number; reviewCount: number; amenities: string[];
  availableRooms?: FreeRoomsResult;
}
export interface HotelResult extends Omit<HotelDetails, '_id'> {
  hotelId: string; minPricePerNight: number; freeRooms: number;
}
export function searchHotels(query: URLSearchParams) {
  return api<Paginated<HotelResult>>(`/hotels/search?${query}`, { cache: 'no-store' });
}
export function hotelDetails(id: string, query: URLSearchParams) {
  return api<HotelDetails>(`/hotels/${encodeURIComponent(id)}?${query}`, { cache: 'no-store' });
}
export function validStay(start: string, end: string) {
  const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
  return valid(start) && valid(end) && start >= new Date().toISOString().slice(0, 10) && end > start;
}
