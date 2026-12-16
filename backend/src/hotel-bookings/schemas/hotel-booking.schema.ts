// Changed by Mohamed Hesham: PAY-04
import { PLATFORM_CURRENCY } from '../../common/constants/currency.js';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// Changed by Mohamed Hesham: ObjectId schema type (MongooseSchema.Types.ObjectId).
import { Types, Schema as MongooseSchema } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import {
  HotelPoliciesSchema,
} from '../../hotels/schemas/hotel.schema.js';

import type {
  HotelPolicies,
} from '../../hotels/schemas/hotel.schema.js';

import { BookingStatus } from '../enums/booking-status.enum.js';

export type HotelBookingDocument =
  HydratedDocument<HotelBooking>;

// ==========================================
// BOOKED ROOM SUB-SCHEMA
// ==========================================

@Schema({ _id: false })
export class BookedRoom {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Room',
    required: true,
  })
  roomId: Types.ObjectId;

  @Prop({ required: true })
  roomName: string;

  @Prop({ required: true, min: 0 })
  pricePerNight: number;

  // Added by Mohamed Hesham: HTL-16. Defaults keep older bookings saveable.
  @Prop({ type: Number, default: 0, min: 0 })
  adults: number;

  @Prop({ type: [Number], default: [] })
  childrenAges: number[];
}

export const BookedRoomSchema =
  SchemaFactory.createForClass(BookedRoom);

// ==========================================
// HOTEL BOOKING SCHEMA
// ==========================================

@Schema({ timestamps: true })
export class HotelBooking {
  // Booking owner
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: Types.ObjectId;

  // Selected hotel
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Hotel',
    required: true,
  })
  hotelId: Types.ObjectId;

  // Selected rooms and their original prices
  @Prop({
    type: [BookedRoomSchema],
    required: true,
    validate: {
      validator: (rooms: BookedRoom[]) => rooms.length > 0,
      message: 'At least one room must be selected',
    },
  })
  rooms: BookedRoom[];

  // Stay information
  @Prop({ type: Date, required: true })
  checkIn: Date;

  @Prop({ type: Date, required: true })
  checkOut: Date;

  @Prop({ required: true, min: 1 })
  nights: number;

  @Prop({ required: true, min: 1 })
  guests: number;

  // Pricing information
  @Prop({ required: true, min: 0 })
  totalPrice: number;

  @Prop({
    required: true,
    // Changed by Mohamed Hesham: PAY-04
    default: PLATFORM_CURRENCY,
    uppercase: true,
    trim: true,
  })
  currency: string;

  // Unique booking reference (HTL-17)
  @Prop({ unique: true, sparse: true })
  bookingReference?: string;

  // Booking status
  @Prop({
    type: String,
    enum: Object.values(BookingStatus),
    default: BookingStatus.PendingPayment,
    required: true,
  })
  status: BookingStatus;

  // Original hotel policies
  @Prop({
    type: HotelPoliciesSchema,
    required: true,
  })
  policies: HotelPolicies;

  // Payment integration
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Payment',
    default: null,
  })
  paymentId: Types.ObjectId | null;

  // Policy acceptance timestamp
  @Prop({ type: Date, default: null })
  policyAcceptedAt: Date | null;

  // Payment deadline
  @Prop({ type: Date, required: true })
  expiresAt: Date;

  // Actual expiration timestamp
  @Prop({ type: Date, default: null })
  expiredAt: Date | null;

  // Successful confirmation timestamp
  @Prop({ type: Date, default: null })
  confirmedAt: Date | null;

  // Cancellation timestamp
@Prop({ type: Date, default: null })
cancelledAt: Date | null;

// Refund amount
@Prop({ type: Number, default: 0, min: 0 })
refundAmount: number;

// Refund percentage
@Prop({ type: Number, default: 0, min: 0, max: 100 })
refundPercent: number;

// Refund status
@Prop({
  type: String,
  enum: ['Not Required', 'Pending', 'Processed', 'Refunded', 'Failed'],
  default: 'Not Required',
})
refundStatus: string;

@Prop({ type: String })
refundId?: string;

// Refund request timestamp
@Prop({ type: Date, default: null })
refundRequestedAt: Date | null;

// Automatically managed by Mongoose
createdAt: Date;
updatedAt: Date;
}

export const HotelBookingSchema =
  SchemaFactory.createForClass(HotelBooking);

// ==========================================
// DATABASE INDEXES
// ==========================================

// Retrieve a user's bookings efficiently
HotelBookingSchema.index({
  userId: 1,
  createdAt: -1,
});

// Retrieve hotel reservations by status
HotelBookingSchema.index({
  hotelId: 1,
  status: 1,
});

// Find pending bookings that have expired
HotelBookingSchema.index({
  status: 1,
  expiresAt: 1,
});

// Retrieve hotel bookings within a date range
HotelBookingSchema.index({
  hotelId: 1,
  checkIn: 1,
  checkOut: 1,
});

HotelBookingSchema.index({ refundStatus: 1 });
