// API calls for the hotel moderator dashboard: Hana Tarek (Milestone 2, MH)
import { api } from '@/lib/api';
import type { Paginated } from '@/lib/api';

export type RoomType = 'single' | 'double' | 'twin' | 'suite' | 'family';
export const ROOM_TYPES: RoomType[] = ['single', 'double', 'twin', 'suite', 'family'];

export interface CancellationTier {
  daysBeforeCheckIn: number;
  refundPercent: number;
}

export interface ModeratorHotel {
  _id: string;
  name: string;
  description: string;
  cityId: string;
  address: string;
  starRating?: number;
  amenities: string[];
  images: string[];
  checkInTime: string;
  checkOutTime: string;
  policies?: { cancellationTiers: CancellationTier[]; houseRules?: string[] };
  isActive: boolean;
}

export interface Room {
  _id: string;
  hotelId: string;
  name: string;
  type: RoomType;
  beds: number;
  maxAdults: number;
  maxChildren: number;
  pricePerNight: number;
  amenities: string[];
  isActive: boolean;
}

export interface RoomInput {
  name: string;
  type: RoomType;
  beds: number;
  maxAdults: number;
  maxChildren?: number;
  pricePerNight: number;
  amenities?: string[];
}
export type UpdateHotelInput = Partial<
  Pick<ModeratorHotel, 'name' | 'description' | 'cityId' | 'address' | 'starRating' | 'amenities'>
>;

export interface PoliciesInput {
  checkInTime: string;
  checkOutTime: string;
  cancellationTiers: CancellationTier[];
}

export interface PoliciesResult {
  checkInTime: string;
  checkOutTime: string;
  cancellationTiers: CancellationTier[];
}

const id = (value: string) => encodeURIComponent(value);

export function getHotel(hotelId: string) {
  return api<ModeratorHotel>(`/hotels/${id(hotelId)}`);
}

export function updateHotel(hotelId: string, input: UpdateHotelInput) {
  return api<ModeratorHotel>(`/hotels/${id(hotelId)}`, { method: 'PATCH', json: input });
}

export function updatePolicies(hotelId: string, input: PoliciesInput) {
  return api<PoliciesResult>(`/hotels/${id(hotelId)}/policies`, { method: 'PUT', json: input });
}

export function deleteHotelImage(hotelId: string, imageUrl: string) {
  const filename = imageUrl.split('/').pop() ?? '';
  return api<ModeratorHotel>(`/hotels/${id(hotelId)}/images/${id(filename)}`, { method: 'DELETE' });
}
export function listRooms(hotelId: string, params: { page?: number; limit?: number } = {}) {
  const query = new URLSearchParams();
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return api<Paginated<Room>>(`/hotels/${id(hotelId)}/rooms${qs ? `?${qs}` : ''}`);
}

export function createRoom(hotelId: string, input: RoomInput) {
  return api<Room>(`/hotels/${id(hotelId)}/rooms`, { method: 'POST', json: input });
}

export function updateRoom(hotelId: string, roomId: string, input: Partial<RoomInput> & { isActive?: boolean }) {
  return api<Room>(`/hotels/${id(hotelId)}/rooms/${id(roomId)}`, { method: 'PATCH', json: input });
}

export function deleteRoom(hotelId: string, roomId: string) {
  return api<{ message: string }>(`/hotels/${id(hotelId)}/rooms/${id(roomId)}`, { method: 'DELETE' });
}
export type NightAction = 'BLOCK' | 'UNBLOCK' | 'REMOVE';

export interface DateRange {
  /** First night, "YYYY-MM-DD". */
  startDate: string;
  /** Day after the last night (like a check-out day), "YYYY-MM-DD". */
  endDate: string;
}

export function openNights(hotelId: string, roomId: string, range: DateRange) {
  return api<{ created: number }>(`/hotels/${id(hotelId)}/rooms/${id(roomId)}/availability`, {
    method: 'POST',
    json: range,
  });
}

export function changeNights(hotelId: string, roomId: string, range: DateRange, action: NightAction) {
  return api<{ requested: number; modified?: number; removed?: number }>(
    `/hotels/${id(hotelId)}/rooms/${id(roomId)}/availability`,
    { method: 'PATCH', json: { ...range, action } },
  );
  
}
export type NightStatus = 'AVAILABLE' | 'BOOKED' | 'BLOCKED';

export interface NightView {
  date: string;
  status: NightStatus;
  bookingReference?: string;
}

export interface RoomStatusRow {
  roomId: string;
  name: string;
  isActive: boolean;
  nights: NightView[];
}

export function getRoomStatus(
  hotelId: string,
  params: DateRange & { page?: number; limit?: number },
) {
  const query = new URLSearchParams({ startDate: params.startDate, endDate: params.endDate });
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  return api<Paginated<RoomStatusRow>>(`/hotels/${id(hotelId)}/availability?${query.toString()}`);
}
export const RESERVATION_STATUSES = ['Pending Payment', 'Confirmed', 'Completed', 'Cancelled', 'Expired'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface ReservationRoom {
  roomId: string;
  roomName: string;
  pricePerNight: number;
  adults: number;
  childrenAges: number[];
}

export interface Reservation {
  _id: string;
  bookingReference?: string;
  userId: { _id: string; firstName: string; lastName: string } | null;
  rooms: ReservationRoom[];
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalPrice: number;
  status: ReservationStatus;
  confirmedAt?: string | null;
  createdAt: string;
}

export function listReservations(
  hotelId: string,
  params: { status?: ReservationStatus; page?: number; limit?: number } = {},
) {
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return api<Paginated<Reservation>>(`/hotels/${id(hotelId)}/reservations${qs ? `?${qs}` : ''}`);
}