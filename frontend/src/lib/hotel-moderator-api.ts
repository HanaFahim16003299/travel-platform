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