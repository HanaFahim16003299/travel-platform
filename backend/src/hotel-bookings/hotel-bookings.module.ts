import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentsModule } from '../payments/payments.module.js';

import {
  HotelBooking,
  HotelBookingSchema,
} from './schemas/hotel-booking.schema.js';

import { HotelsModule } from '../hotels/hotels.module.js';

import { HotelBookingsController } from './hotel-bookings.controller.js';

import { HotelBookingsService } from './hotel-bookings.service.js';

// Added by Mohamed Hesham: HTL-22 reservations controller and service.
import { HotelReservationsController } from './reservations/hotel-reservations.controller.js';
import { HotelReservationsService } from './reservations/hotel-reservations.service.js';

// Added by Mohamed Hesham: HTL-18.
import { HotelBookingsScheduler } from './hotel-bookings.scheduler.js';

// Added by Mohamed Hesham: HTL-17, GEN-01.
import { HotelBookingNotifier } from './hotel-booking-notifier.service.js';

@Module({
  imports: [
    HotelsModule,
    PaymentsModule,

    MongooseModule.forFeature([
      {
        name: HotelBooking.name,
        schema: HotelBookingSchema,
      },
    ]),
  ],

  controllers: [HotelBookingsController, HotelReservationsController],

  providers: [
    HotelBookingsService,
    HotelReservationsService,
    HotelBookingsScheduler,
    HotelBookingNotifier,
  ],

  exports: [HotelBookingsService, MongooseModule],
})
export class HotelBookingsModule {}
