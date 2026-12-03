// Added by Mohamed Hesham: ObjectId schema type.
// `type: Types.ObjectId` (the value class) stores a field as Mixed: Mongoose then
// never converts text to an ObjectId, so searches silently find nothing.
// The schema type is `MongooseSchema.Types.ObjectId`.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import mongoose from 'mongoose';
import { FlightBookingSchema } from '../flight-bookings/schemas/flight-booking.schema.js';
import { FlightSchema } from '../flights/schemas/flight.schema.js';
import { HotelBookingSchema } from '../hotel-bookings/schemas/hotel-booking.schema.js';

const SRC = join(process.cwd(), 'src');
const ID = '65f000000000000000000001';
const WRONG_DECLARATION = /type:\s*(mongoose\.)?Types\.ObjectId/;

describe('schema id types', () => {
  it('no schema file declares a field with the Types.ObjectId value class', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter(
      (file) => file.endsWith('.schema.ts'),
    );

    const offenders = files.filter((file) =>
      WRONG_DECLARATION.test(readFileSync(join(SRC, file), 'utf8')),
    );

    expect(files.length).toBeGreaterThan(15); // guards against finding nothing
    expect(offenders.sort()).toEqual([]);
  });

  it('stores the ids of a new flight as ObjectIds (flight search, FLT-11)', () => {
    const Flight = mongoose.model('SpecFlight', FlightSchema);

    const flight = new Flight({ airlineId: ID, departureAirportId: ID });

    expect(flight.airlineId).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(flight.departureAirportId).toBeInstanceOf(mongoose.Types.ObjectId);
  });

  it('converts the userId filter of the seat hold (FLT-22)', () => {
    const Booking = mongoose.model('SpecFlightBooking', FlightBookingSchema);

    const filter = Booking.find({ userId: ID }).cast() as { userId: unknown };

    expect(filter.userId).toBeInstanceOf(mongoose.Types.ObjectId);
  });

  it('stores the ids of a new hotel booking as ObjectIds (ACC-17 user filter)', () => {
    const Booking = mongoose.model('SpecHotelBooking', HotelBookingSchema);

    const booking = new Booking({ userId: ID, hotelId: ID });

    expect(booking.userId).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(booking.hotelId).toBeInstanceOf(mongoose.Types.ObjectId);
  });
});
