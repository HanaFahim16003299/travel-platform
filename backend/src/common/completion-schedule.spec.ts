// Added by Mohamed Hesham: GEN-11, HTL-23 - bookings become Completed within a minute.
import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { CronExpression } from '@nestjs/schedule';

vi.mock('../hotel-bookings/hotel-bookings.service.js', () => ({ HotelBookingsService: class {} }));
vi.mock('../flight-bookings/flight-bookings.service.js', () => ({ FlightBookingsService: class {} }));
vi.mock('../flight-bookings/seat-hold.service.js', () => ({ SeatHoldService: class {} }));

const { HotelBookingsScheduler } = await import('../hotel-bookings/hotel-bookings.scheduler.js');
const { FlightBookingsScheduler } = await import('../flight-bookings/flight-bookings.scheduler.js');

const cronOf = (method: object) => Reflect.getMetadata('SCHEDULE_CRON_OPTIONS', method)?.cronTime;

describe('completion jobs', () => {
  it('run every minute', () => {
    expect(cronOf(HotelBookingsScheduler.prototype.completeStays)).toBe(CronExpression.EVERY_MINUTE);
    expect(cronOf(FlightBookingsScheduler.prototype.completeDeparted)).toBe(CronExpression.EVERY_MINUTE);
  });
});
