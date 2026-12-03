import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// Changed by Mohamed Hesham: ObjectId schema type (MongooseSchema.Types.ObjectId).
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';

// Added by Mohamed Hesham: PAY-04
import { PLATFORM_CURRENCY } from '../../common/constants/currency.js';

export enum FlightStatus {
  Scheduled = 'scheduled',
  Cancelled = 'cancelled',
  // FLT-30: set by FlightsScheduler once the departure time has passed (was the unused
  // Completed; renamed by Joumana Hozayen, review C7).
  Departed = 'departed',
}

export enum CabinClass {
  Economy = 'economy',
  PremiumEconomy = 'premium_economy',
  Business = 'business',
  First = 'first',
}

@Schema({ timestamps: true })
export class FlightCabin {
  declare _id: Types.ObjectId;

  @Prop({ type: String, required: true, enum: Object.values(CabinClass) })
  cabinClass: CabinClass;

  @Prop({ required: true, min: 0 })
  capacity: number;

  @Prop({ required: true, min: 0 })
  availableSeats: number;

  @Prop({ required: true, min: 0 })
  price: number;

  // Changed by Mohamed Hesham: PAY-04
  @Prop({ required: true, default: PLATFORM_CURRENCY, uppercase: true })
  currency: string;

  // Added by Mohamed Hesham: FLT-04, FLT-08, FLT-17. Not required in the schema so
  // flights saved before these fields existed can still be saved.
  @Prop({ type: Number, min: 0 })
  freeCheckedBags?: number;

  @Prop({ type: Number, min: 0 })
  checkedBagWeightKg?: number;
}

export const FlightCabinSchema = SchemaFactory.createForClass(FlightCabin);
export type FlightDocument = HydratedDocument<Flight>;

@Schema({ timestamps: true })
export class Flight {
  declare _id: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Airline', required: true, index: true })
  airlineId: Types.ObjectId;

  @Prop({ required: true, trim: true, uppercase: true })
  flightNumber: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  departureAirportId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  arrivalAirportId: Types.ObjectId;

  @Prop({ required: true, type: Date, index: true })
  departureTime: Date;

  @Prop({ required: true, type: Date })
  arrivalTime: Date;

  // Added by Mohamed Hesham: FLT-03 - YYYY-MM-DD at the departure airport.
  @Prop({ type: String })
  departureDate?: string;

  @Prop({
    type: String,
    enum: Object.values(FlightStatus),
    default: FlightStatus.Scheduled,
    index: true,
  })
  status: FlightStatus;

  @Prop({ type: [FlightCabinSchema], default: [] })
  cabins: FlightCabin[];
}

export const FlightSchema = SchemaFactory.createForClass(Flight);
FlightSchema.index({
  departureAirportId: 1,
  arrivalAirportId: 1,
  departureTime: 1,
});
// Changed by Mohamed Hesham: FLT-03 - a flight number repeats on other dates. Databases
// created earlier still hold the old airlineId_1_flightNumber_1 index: drop it once.
FlightSchema.index(
  { airlineId: 1, flightNumber: 1, departureDate: 1 },
  { unique: true },
);
