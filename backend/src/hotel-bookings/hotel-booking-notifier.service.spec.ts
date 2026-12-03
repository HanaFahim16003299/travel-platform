// Added by Mohamed Hesham: HTL-17, GEN-01.
import { describe, it, expect, vi } from 'vitest';
import { HotelBookingNotifier } from './hotel-booking-notifier.service.js';

const booking = {
  _id: 'e'.repeat(24),
  userId: 'a'.repeat(24),
  hotelId: 'b'.repeat(24),
  bookingReference: 'ABC234',
  checkIn: new Date('2099-01-10T00:00:00.000Z'),
  checkOut: new Date('2099-01-12T00:00:00.000Z'),
  refundAmount: 0,
  currency: 'USD',
};

function setup(create = vi.fn()) {
  const lean = vi.fn().mockResolvedValue({ name: 'Nile View' });
  const select = vi.fn().mockReturnValue({ lean });
  const hotelModel = { findById: vi.fn().mockReturnValue({ select }) };
  const notifier = new HotelBookingNotifier(
    hotelModel as never,
    { create } as never,
  );
  return { notifier, create };
}

describe('HotelBookingNotifier', () => {
  it('puts the reference, hotel and dates in the confirmation', async () => {
    const { notifier, create } = setup();
    await notifier.confirmed(booking);
    expect(create).toHaveBeenCalledWith({
      userId: booking.userId,
      type: 'booking_state_changed',
      title: 'Hotel reservation confirmed',
      message:
        'Reservation ABC234 at Nile View, 2099-01-10 to 2099-01-12, is confirmed.',
      referenceType: 'hotel_booking',
      referenceId: booking._id,
    });
  });

  it('says that no refund applies when it is 0', async () => {
    const { notifier, create } = setup();
    await notifier.cancelled(booking);
    expect(create.mock.calls[0][0].message).toBe(
      'Reservation ABC234 at Nile View, 2099-01-10 to 2099-01-12, was cancelled. No refund applies.',
    );
  });

  it('never throws when the notification cannot be stored', async () => {
    const { notifier } = setup(vi.fn().mockRejectedValue(new Error('down')));
    await expect(notifier.confirmed(booking)).resolves.toBeUndefined();
  });
});
