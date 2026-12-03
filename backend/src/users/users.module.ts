import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { FlightBookingsModule } from '../flight-bookings/flight-bookings.module.js';

// Added by Mohamed Hesham: ACC-12
import { HotelBookingsModule } from '../hotel-bookings/hotel-bookings.module.js';

// User model comes from the @Global AuthModule. FlightBookingsModule: ACC-12 check (Joumana Hozayen, review B1).
// Changed by Mohamed Hesham: ACC-12 - hotel stays block deactivation too.
@Module({
  imports: [FlightBookingsModule, HotelBookingsModule],
  controllers: [UsersController],
})
export class UsersModule {}
