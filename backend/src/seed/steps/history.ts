// Past records: HB1, FB6 and the stays behind RV1. The booking services refuse past dates,
// so these are written directly and have no Stripe payment.
import { PLATFORM_CURRENCY } from '../../common/constants/currency.js';
import { generateBookingReference } from '../../flight-bookings/domain/booking-reference.js';
import { FlightBookingStatus, PassengerType } from '../../flight-bookings/flight-booking.enums.js';
import { FlightBooking } from '../../flight-bookings/schemas/flight-booking.schema.js';
import { Flight } from '../../flights/schemas/flight.schema.js';
import { BookingStatus } from '../../hotel-bookings/enums/booking-status.enum.js';
import { HotelBooking } from '../../hotel-bookings/schemas/hotel-booking.schema.js';
import { Hotel } from '../../hotels/schemas/hotel.schema.js';
import { Room } from '../../hotels/schemas/room.schema.js';
import { Review } from '../../reviews/schemas/review.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';

/** RV1: guest, rating, comment. U1 is missing on purpose: HB1 must still be unreviewed. */
const REVIEWS: [guest: string, rating: number, comment: string][] = [
  ['U5', 5, 'Wonderful view of the river.'],
  ['U2', 4, 'Friendly staff and a good breakfast.'],
  ['U6', 3, 'Nice room, slow lift.'],
  ['U7', 5, 'Very clean and quiet.'],
  ['U3', 2, 'The room was smaller than expected.'],
  ['U4', 4, 'Great location.'],
  ['U2', 5, 'Even better the second time.'],
  ['U6', 4, 'Good value for the price.'],
  ['U7', 3, 'The pool was closed.'],
  ['U4', 5, 'Would come back.'],
  ['U2', 4, 'Easy check-in.'],
  ['U7', 1, 'Too noisy at night for me.'],
];
const REVIEWED_ROOMS = ['R1', 'R2', 'R3', 'R8'];

interface Stay {
  key: string;
  guest: string;
  room: string;
  /** Days after D, so a past stay has a negative number. */
  firstNight: number;
  nights: number;
}

async function completedStay(ctx: SeedContext, { key, guest, room: roomKey, firstNight, nights }: Stay) {
  const hotel = await ctx.model(Hotel).findById(seedId('H1')).lean();
  const room = await ctx.model(Room).findById(seedId(roomKey)).lean();
  if (!hotel || !room) throw new Error('H1 and its rooms must be seeded first');
  const bookedAt = ctx.day(firstNight - 10);
  await ctx.model(HotelBooking).create({
    _id: seedId(key),
    userId: seedId(guest),
    hotelId: hotel._id,
    rooms: [{ roomId: room._id, roomName: room.name, pricePerNight: room.pricePerNight, adults: 1, childrenAges: [] }],
    checkIn: ctx.day(firstNight),
    checkOut: ctx.day(firstNight + nights),
    nights,
    guests: 1,
    totalPrice: room.pricePerNight * nights,
    currency: PLATFORM_CURRENCY,
    policies: hotel.policies,
    status: BookingStatus.Completed,
    bookingReference: generateBookingReference(),
    policyAcceptedAt: bookedAt,
    expiresAt: bookedAt,
    confirmedAt: bookedAt,
    createdAt: bookedAt,
  });
}

async function seedReviews(ctx: SeedContext) {
  for (const [i, [guest, rating, comment]] of REVIEWS.entries()) {
    const key = `RV1-${i + 1}`;
    const stayKey = `${key}-stay`;
    const firstNight = -10 - i * 5;
    await completedStay(ctx, { key: stayKey, guest, room: REVIEWED_ROOMS[i % REVIEWED_ROOMS.length], firstNight, nights: 2 });
    await ctx.model(Review).create({
      _id: seedId(key),
      userId: seedId(guest),
      hotelId: seedId('H1'),
      bookingId: seedId(stayKey),
      rating,
      comment,
      createdAt: ctx.day(firstNight + 3),
    });
  }
  const average = REVIEWS.reduce((sum, [, rating]) => sum + rating, 0) / REVIEWS.length;
  await ctx
    .model(Hotel)
    .updateOne({ _id: seedId('H1') }, { $set: { averageRating: Math.round(average * 100) / 100, reviewCount: REVIEWS.length } });
}

async function seedPastFlightBooking(ctx: SeedContext) {
  const flight = await ctx.model(Flight).findById(seedId('F6')).lean();
  if (!flight) throw new Error('F6 must be seeded first');
  const [cabin] = flight.cabins;
  const bookedAt = ctx.day(-20);
  const reference = generateBookingReference();
  await ctx.model(FlightBooking).create({
    _id: seedId('FB6'),
    userId: seedId('U1'),
    flightId: flight._id,
    cabinId: cabin._id,
    segments: [
      {
        flightId: flight._id,
        cabinId: cabin._id,
        airlineId: flight.airlineId,
        flightNumber: flight.flightNumber,
        departureAirportId: flight.departureAirportId,
        arrivalAirportId: flight.arrivalAirportId,
        departureAt: flight.departureTime,
        arrivalAt: flight.arrivalTime,
        cabinClass: cabin.cabinClass,
        unitPrice: cabin.price,
        freeCheckedBags: cabin.freeCheckedBags,
        checkedBagWeightKg: cabin.checkedBagWeightKg,
      },
    ],
    passengers: [
      {
        firstName: 'Omar',
        lastName: 'Main',
        dateOfBirth: new Date('1995-05-20'),
        documentNumber: 'TEST-U1',
        type: PassengerType.ADULT,
        ticketNumber: `${reference}-01`,
      },
    ],
    seatCount: 1,
    status: FlightBookingStatus.COMPLETED,
    baseFare: cabin.price,
    baggageFees: 0,
    totalPrice: cabin.price,
    currency: PLATFORM_CURRENCY,
    bookingReference: reference,
    policyAcceptedAt: bookedAt,
    confirmedAt: bookedAt,
    createdAt: bookedAt,
  });
  await ctx
    .model(Flight)
    .updateOne({ _id: flight._id, 'cabins._id': cabin._id }, { $inc: { 'cabins.$.availableSeats': -1 } });
}

export async function seedHistory(ctx: SeedContext) {
  await completedStay(ctx, { key: 'HB1', guest: 'U1', room: 'R7', firstNight: -5, nights: 2 });
  await seedReviews(ctx);
  await seedPastFlightBooking(ctx);
}
