// Added by Mohamed Hesham: ITN-10, ITN-12
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';

@Schema({ timestamps: true })
export class Activity {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Itinerary', required: true, index: true })
  itineraryId: Types.ObjectId;

  /** _id of the embedded itinerary day. */
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  dayId: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ type: String, required: true, trim: true, maxlength: 2000 })
  description: string;

  /** "HH:mm", local to the day's city. */
  @Prop({ type: String })
  time?: string;

  @Prop({ type: Number, min: 0 })
  cost?: number;

  /** Set exactly when cost is set. */
  @Prop({ type: String })
  currency?: string;

  /** Public urls ("/uploads/<file>"). */
  @Prop({ type: [String], default: [] })
  images: string[];
}

export type ActivityDocument = HydratedDocument<Activity>;
export const ActivitySchema = SchemaFactory.createForClass(Activity);
