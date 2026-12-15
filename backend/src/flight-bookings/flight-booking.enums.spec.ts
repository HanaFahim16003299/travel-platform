import { describe, expect, it } from 'vitest';
import { BookingStatus } from '../hotel-bookings/enums/booking-status.enum.js';
import { FlightBookingStatus } from './flight-booking.enums.js';

// Added by Mohamed Hesham: GEN-11
describe('GEN-11: booking status words', () => {
  it('flights use the same words as hotels, plus Draft', () => {
    expect(Object.values(FlightBookingStatus).sort()).toEqual(
      [...Object.values(BookingStatus), 'Draft'].sort(),
    );
  });

  it('uses the words of the requirement', () => {
    expect(Object.values(BookingStatus).sort()).toEqual([
      'Cancelled',
      'Completed',
      'Confirmed',
      'Expired',
      'Pending Payment',
    ]);
  });
});
