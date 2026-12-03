import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlightBooking, FlightBookingSchema } from '../flight-bookings/schemas/flight-booking.schema.js';
import { HotelBooking, HotelBookingSchema } from '../hotel-bookings/schemas/hotel-booking.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { AdminBookingsController } from './admin-bookings.controller.js';
import { AdminBookingsService } from './admin-bookings.service.js';
import { AdminSeedService } from './admin-seed.service.js';
// Added by Mohamed Hesham: ACC-17
import { Airline, AirlineSchema } from '../airlines/schemas/airline.schema.js';
import { Hotel, HotelSchema } from '../hotels/schemas/hotel.schema.js';
import { BookingNamesService } from './booking-names.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FlightBooking.name, schema: FlightBookingSchema },
      { name: HotelBooking.name, schema: HotelBookingSchema },
      { name: User.name, schema: UserSchema },
      // Added by Mohamed Hesham: ACC-17
      { name: Airline.name, schema: AirlineSchema },
      { name: Hotel.name, schema: HotelSchema },
    ]),
  ],
  controllers: [AdminBookingsController],
  providers: [AdminBookingsService, AdminSeedService, BookingNamesService],
})
export class AdminModule {}
