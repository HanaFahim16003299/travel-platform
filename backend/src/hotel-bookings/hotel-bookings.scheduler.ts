// Added by Mohamed Hesham: HTL-18, HTL-23.
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { HotelBookingsService } from './hotel-bookings.service.js';

@Injectable()
export class HotelBookingsScheduler {
  constructor(private readonly bookings: HotelBookingsService) {}

  /** HTL-18: unpaid holds become Expired and release their rooms. */
  @Cron(CronExpression.EVERY_MINUTE)
  expireHolds() {
    return this.bookings.expireStaleHolds();
  }

  /** HTL-23, GEN-11: Confirmed stays become Completed after check-out. */
  // Changed by Mohamed Hesham: GEN-11 - was hourly.
  @Cron(CronExpression.EVERY_MINUTE)
  completeStays() {
    return this.bookings.completePastStays();
  }
}
