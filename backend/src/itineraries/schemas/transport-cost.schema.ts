// Added by Mohamed Hesham: ITN-16
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';

@Schema({ timestamps: true })
export class TransportCost {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Itinerary', required: true, index: true })
  itineraryId: Types.ObjectId;

  /** _id of the embedded itinerary day. */
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  dayId: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 50 })
  mode: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'City', required: true })
  fromCityId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'City', required: true })
  toCityId: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 0 })
  amount: number;

  @Prop({ type: String, required: true })
  currency: string;
}

export type TransportCostDocument = HydratedDocument<TransportCost>;
export const TransportCostSchema = SchemaFactory.createForClass(TransportCost);
