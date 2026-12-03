
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  Review,
  ReviewSchema,
} from './schemas/review.schema.js';

import {
  HotelBookingsModule,
} from '../hotel-bookings/hotel-bookings.module.js';

import {
  HotelsModule,
} from '../hotels/hotels.module.js';

import { ReviewsController } from './reviews.controller.js';
import { ReviewsService } from './reviews.service.js';
// Added by Mohamed Hesham: GEN-10
import { ReviewModerationService } from './review-moderation.service.js';

@Module({
  imports: [
    HotelBookingsModule,
    HotelsModule,

    MongooseModule.forFeature([
      {
        name: Review.name,
        schema: ReviewSchema,
      },
    ]),
  ],

  controllers: [ReviewsController],

  providers: [ReviewsService, ReviewModerationService],

  exports: [
    ReviewsService,
    // Added by Mohamed Hesham: GEN-09, GEN-10
    ReviewModerationService,
    MongooseModule,
  ],
})
export class ReviewsModule {}
