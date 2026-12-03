// Added by Mohamed Hesham: HTL-21, who may be cancelled and what comes back.
import { BadRequestException, ConflictException } from '@nestjs/common';
import { BookingStatus } from '../enums/booking-status.enum.js';
import type { HotelPolicies } from '../../hotels/schemas/hotel.schema.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface CancellableStay {
  status: BookingStatus;
  checkIn: Date;
  totalPrice: number;
  policies?: HotelPolicies;
}

/** HTL-21, GEN-11: only a Confirmed reservation, only before check-in. */
export function assertCancellable(booking: CancellableStay, now: Date): void {
  if (booking.status !== BookingStatus.Confirmed) {
    throw new BadRequestException(
      'Only confirmed reservations can be cancelled',
    );
  }
  if (now >= booking.checkIn) {
    throw new BadRequestException('Bookings cannot be cancelled after check-in');
  }
}

/** HTL-10: the tier with the highest threshold not above the days remaining. */
export function computeRefund(booking: CancellableStay, now: Date) {
  const daysBeforeCheckIn = Math.floor(
    (booking.checkIn.getTime() - now.getTime()) / MS_PER_DAY,
  );
  const tiers = booking.policies?.cancellationTiers ?? [];
  const applicable = [...tiers]
    .sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn)
    .find((tier) => daysBeforeCheckIn >= tier.daysBeforeCheckIn);
  const refundPercent = applicable?.refundPercent ?? 0;

  if (
    !Number.isFinite(refundPercent) ||
    refundPercent < 0 ||
    refundPercent > 100
  ) {
    throw new ConflictException(
      'Invalid cancellation policy refund percentage',
    );
  }

  const totalInCents = Math.round(booking.totalPrice * 100);
  const refundAmount = Math.round((totalInCents * refundPercent) / 100) / 100;

  return { refundPercent, refundAmount };
}
