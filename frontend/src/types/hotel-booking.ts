// Hotel booking types: Joumana Hozayen (HT2)
// Written from the backend source (hotel-bookings, hotels, reviews modules).

export type HotelBookingStatus = 'Pending Payment' | 'Confirmed' | 'Cancelled' | 'Expired' | 'Completed';
export type HotelBookingGroup = 'upcoming' | 'past' | 'cancelled';

export interface CancellationTier {
  daysBeforeCheckIn: number;
  refundPercent: number;
}

export interface HotelPolicies {
  cancellationTiers: CancellationTier[];
  houseRules: string[];
}

// GET /hotels/:id (only the fields this package uses).
export interface HotelSummary {
  _id: string;
  name: string;
  address: string;
  description?: string;
  checkInTime: string;
  checkOutTime: string;
  images: string[];
  policies?: HotelPolicies;
  isActive?: boolean;
}

// One row of GET /hotels/:id/rooms/available.
export interface FreeRoom {
  roomId: string;
  name: string;
  type: string;
  beds: number;
  maxAdults: number;
  maxChildren: number;
  amenities: string[];
  pricePerNight: number;
  totalPrice: number;
}

export interface FreeRoomsResult {
  nights: number;
  data: FreeRoom[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

// What POST /hotel-bookings expects for each room.
export interface RoomSelection {
  roomId: string;
  adults: number;
  childrenAges: number[];
}

export interface BookedRoom {
  roomId: string;
  roomName: string;
  pricePerNight: number;
  adults: number;
  childrenAges: number[];
}

export interface HotelBooking {
  _id: string;
  // Populated with name, address and images. A plain id if the hotel is gone.
  hotelId: { _id: string; name: string; address: string; images: string[] } | string | null;
  rooms: BookedRoom[];
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalPrice: number;
  currency: string;
  bookingReference?: string;
  status: HotelBookingStatus;
  policies?: HotelPolicies;
  expiresAt?: string;
  cancelledAt?: string | null;
  refundAmount?: number;
  refundPercent?: number;
  refundStatus?: string;
  refundId?: string;
  createdAt: string;
}

// GET /hotel-bookings/:id/cancellation-quote
export interface CancellationQuote {
  bookingId: string;
  totalPrice: number;
  currency: string;
  refundPercent: number;
  refundAmount: number;
}

export interface HotelReview {
  _id: string;
  rating: number;
  comment?: string;
  hidden?: boolean;
  // Populated author. _id is null for a deleted account.
  userId: { _id: string | null; firstName?: string; lastName?: string } | string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HotelReviewsPage {
  averageRating: number;
  reviewCount: number;
  data: HotelReview[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}
