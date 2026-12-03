// Added by Mohamed Hesham: ACC-17
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../users/schemas/user.schema.js';
import { Airline } from '../airlines/schemas/airline.schema.js';
import { Hotel } from '../hotels/schemas/hotel.schema.js';
import { BookingType } from '../payments/enums/payment.enums.js';

export interface BookingRow {
  bookingType: BookingType;
  userId: string;
  provider: string | null;
}

/** Looks up the user and provider names for one page of the admin booking list. */
@Injectable()
export class BookingNamesService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Airline.name) private readonly airlines: Model<Airline>,
    @InjectModel(Hotel.name) private readonly hotels: Model<Hotel>,
  ) {}

  async withNames<T extends BookingRow>(rows: T[]) {
    const providerIds = (type: BookingType) =>
      rows.flatMap((row) =>
        row.bookingType === type && row.provider ? [row.provider] : [],
      );
    const [users, airlines, hotels] = await Promise.all([
      this.users
        .find({ _id: { $in: rows.map((row) => row.userId) } })
        .select('firstName lastName')
        .lean(),
      this.airlines
        .find({ _id: { $in: providerIds(BookingType.Flight) } })
        .select('name')
        .lean(),
      this.hotels
        .find({ _id: { $in: providerIds(BookingType.Hotel) } })
        .select('name')
        .lean(),
    ]);
    const userNames = new Map(
      users.map((u) => [String(u._id), `${u.firstName} ${u.lastName}`]),
    );
    const providerNames = new Map(
      [...airlines, ...hotels].map((p) => [String(p._id), p.name]),
    );
    return rows.map((row) => ({
      ...row,
      userName: userNames.get(row.userId) ?? null,
      providerName: providerNames.get(row.provider ?? '') ?? null,
    }));
  }
}
