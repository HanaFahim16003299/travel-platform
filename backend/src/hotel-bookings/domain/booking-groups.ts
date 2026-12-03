// Added by Mohamed Hesham: HTL-20, same grouping as flight bookings (FLT-25).
import { BookingStatus } from '../enums/booking-status.enum.js';

export const BOOKING_GROUPS = {
  upcoming: [BookingStatus.PendingPayment, BookingStatus.Confirmed],
  past: [BookingStatus.Completed],
  cancelled: [BookingStatus.Cancelled, BookingStatus.Expired],
};

export type BookingGroup = keyof typeof BOOKING_GROUPS;
