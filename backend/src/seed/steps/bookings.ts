// Rows FB1-FB5, FB7, HB2-HB6, STR and NOT1. They go through the same services as a real
// customer, so seats, nights, refunds and notifications are produced by the application.
import { FlightBookingsService } from '../../flight-bookings/flight-bookings.service.js';
import { PassengerType } from '../../flight-bookings/flight-booking.enums.js';
import { FlightBooking } from '../../flight-bookings/schemas/flight-booking.schema.js';
import { localDateTimeOf } from '../../flights/domain/airport-time.js';
import { Flight } from '../../flights/schemas/flight.schema.js';
import { HotelBookingsService } from '../../hotel-bookings/hotel-bookings.service.js';
import { HotelBooking } from '../../hotel-bookings/schemas/hotel-booking.schema.js';
import { Room } from '../../hotels/schemas/room.schema.js';
import { BookingType } from '../../payments/enums/payment.enums.js';
import { PaymentsService } from '../../payments/payments.service.js';
import { Payment } from '../../payments/schemas/payment.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';
import { payBooking, stripeTestSettings } from '../seed-payments.js';

const aMinuteAgo = () => new Date(Date.now() - 60_000);

export async function holdFlight(ctx: SeedContext, userKey: string, flightKey: string) {
  const user = await ctx.actor(userKey);
  const flight = await ctx.model(Flight).findById(seedId(flightKey)).lean();
  if (!flight) throw new Error(`${flightKey} is not seeded yet: run "npm run seed" first`);
  const service = ctx.service(FlightBookingsService);
  const draft = await service.createDraft(user, {
    outbound: { flightId: String(flight._id), cabinId: String(flight.cabins[0]._id) },
    passengers: [
      {
        firstName: 'Test',
        lastName: userKey,
        dateOfBirth: '1995-05-20',
        documentNumber: `TEST-${userKey}`,
        type: PassengerType.ADULT,
        extraBags: 0,
      },
    ],
  });
  const id = String(draft._id);
  await service.hold(user, id, true);
  return { user, id };
}

async function holdRoom(ctx: SeedContext, userKey: string, roomKey: string, from: number, to: number) {
  const user = await ctx.actor(userKey);
  const room = await ctx.model(Room).findById(seedId(roomKey)).lean();
  if (!room) throw new Error(`${roomKey} is not seeded yet: run "npm run seed" first`);
  const service = ctx.service(HotelBookingsService);
  const booking = await service.create(user.id, {
    hotelId: String(room.hotelId),
    checkIn: ctx.dateText(from),
    checkOut: ctx.dateText(to),
    rooms: [{ roomId: String(room._id), adults: 1, childrenAges: [] }],
  });
  const id = String(booking._id);
  await service.acceptPolicies(user, id);
  return { user, id };
}

async function paidFlight(ctx: SeedContext, userKey: string, flightKey: string) {
  const held = await holdFlight(ctx, userKey, flightKey);
  await payBooking(ctx, held.user, BookingType.Flight, held.id);
  return held;
}

async function paidRoom(ctx: SeedContext, userKey: string, roomKey: string, from: number, to: number) {
  const held = await holdRoom(ctx, userKey, roomKey, from, to);
  await payBooking(ctx, held.user, BookingType.Hotel, held.id);
  return held;
}

async function seedFlightBookings(ctx: SeedContext) {
  await paidFlight(ctx, 'U1', 'F4'); // FB1
  const fb2 = await paidFlight(ctx, 'U1', 'F4');
  await ctx.service(FlightBookingsService).cancel(fb2.user, fb2.id);
  await paidFlight(ctx, 'U2', 'F4'); // FB3
  await paidFlight(ctx, 'U6', 'F9'); // FB4
  await paidFlight(ctx, 'U2', 'F5'); // FB5
}

async function seedHotelBookings(ctx: SeedContext) {
  await paidRoom(ctx, 'U1', 'R1', 20, 22); // HB2
  await paidRoom(ctx, 'U2', 'R8', 5, 6); // HB4
  await paidRoom(ctx, 'U2', 'R4', 6, 7); // HB5
  const hb6 = await paidRoom(ctx, 'U1', 'R2', 25, 26);
  await ctx.service(HotelBookingsService).cancel(hb6.user.id, hb6.id);
}

/** FB7 and HB3: holds whose ten minutes are over, each with a cancelled PaymentIntent. */
async function seedExpiredHolds(ctx: SeedContext) {
  const payments = ctx.service(PaymentsService);

  const fb7 = await holdFlight(ctx, 'U2', 'F3');
  await payments.createPayment(fb7.user, { bookingType: BookingType.Flight, bookingId: fb7.id });
  await ctx.model(FlightBooking).updateOne({ _id: fb7.id }, { $set: { holdExpiresAt: aMinuteAgo() } });
  await ctx.service(FlightBookingsService).expireIfDue(fb7.id);

  const hb3 = await holdRoom(ctx, 'U2', 'R3', 5, 8);
  await payments.createPayment(hb3.user, { bookingType: BookingType.Hotel, bookingId: hb3.id });
  await ctx.model(HotelBooking).updateOne({ _id: hb3.id }, { $set: { expiresAt: aMinuteAgo() } });
  await ctx.service(HotelBookingsService).expireBooking(hb3.id);
}

/** NOT1: the passengers of F4 get a "schedule changed" message. The times stay the same. */
async function seedScheduleNotice(ctx: SeedContext) {
  const flight = await ctx.model(Flight).findById(seedId('F4')).lean();
  if (!flight) return;
  await ctx.service(FlightBookingsService).notifyRescheduled({
    flightId: String(flight._id),
    flightNumber: flight.flightNumber,
    departureLocal: localDateTimeOf(flight.departureTime, 'Africa/Cairo'),
    arrivalLocal: localDateTimeOf(flight.arrivalTime, 'Asia/Dubai'),
    departureAt: flight.departureTime,
    arrivalAt: flight.arrivalTime,
  });
}

export async function seedBookings(ctx: SeedContext) {
  stripeTestSettings(); // stop before the first booking when a key is missing
  if (await ctx.model(Payment).exists({}))
    throw new Error('This database already has payments. Run "npm run seed:reset" and "npm run seed" first.');
  await seedFlightBookings(ctx);
  await seedHotelBookings(ctx);
  await seedExpiredHolds(ctx);
  await seedScheduleNotice(ctx);
}
