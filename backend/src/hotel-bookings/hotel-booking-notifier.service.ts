// Added by Mohamed Hesham: HTL-17, GEN-01, in-app messages about a reservation.
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { Hotel } from '../hotels/schemas/hotel.schema.js';
import type { HotelDocument } from '../hotels/schemas/hotel.schema.js';
import { NotificationType } from '../notifications/notification-types.js';
import { NotificationsService } from '../notifications/notifications.service.js';

export interface NotifiableReservation {
  _id: Types.ObjectId | string;
  userId: Types.ObjectId | string;
  hotelId: Types.ObjectId | string;
  bookingReference?: string;
  checkIn: Date;
  checkOut: Date;
  refundAmount: number;
  currency: string;
}

const day = (date: Date) => date.toISOString().slice(0, 10);

@Injectable()
export class HotelBookingNotifier {
  private readonly logger = new Logger(HotelBookingNotifier.name);

  constructor(
    @InjectModel(Hotel.name)
    private readonly hotelModel: Model<HotelDocument>,
    private readonly notifications: NotificationsService,
  ) {}

  confirmed(booking: NotifiableReservation) {
    return this.send(booking, 'Hotel reservation confirmed', 'is confirmed.');
  }

  cancelled(booking: NotifiableReservation) {
    const refund =
      booking.refundAmount > 0
        ? `A refund of ${booking.refundAmount} ${booking.currency} is pending.`
        : 'No refund applies.';
    return this.send(
      booking,
      'Hotel reservation cancelled',
      `was cancelled. ${refund}`,
    );
  }

  /** The booking change is already saved, so a failure here is only logged. */
  private async send(
    booking: NotifiableReservation,
    title: string,
    outcome: string,
  ): Promise<void> {
    try {
      const hotel = await this.hotelModel
        .findById(booking.hotelId)
        .select('name')
        .lean();
      const stay = `${day(booking.checkIn)} to ${day(booking.checkOut)}`;

      await this.notifications.create({
        userId: String(booking.userId),
        type: NotificationType.BookingStateChanged,
        title,
        message: `Reservation ${booking.bookingReference ?? String(booking._id)} at ${hotel?.name ?? 'the hotel'}, ${stay}, ${outcome}`,
        referenceType: 'hotel_booking',
        referenceId: String(booking._id),
      });
    } catch (error) {
      this.logger.warn(
        `Could not notify about hotel booking ${String(booking._id)}: ${String(error)}`,
      );
    }
  }
}
