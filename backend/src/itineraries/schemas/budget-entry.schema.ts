// Added by Mohamed Hesham: ITN-14
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';
import { BudgetCategory } from '../itinerary.constants.js';

@Schema({ timestamps: true })
export class BudgetEntry {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Itinerary', required: true, index: true })
  itineraryId: Types.ObjectId;

  /** _id of the embedded itinerary day. */
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  dayId: Types.ObjectId;

  @Prop({ type: String, enum: BudgetCategory, required: true })
  category: BudgetCategory;

  @Prop({ type: Number, required: true, min: 0 })
  amount: number;

  @Prop({ type: String, required: true })
  currency: string;
}

export type BudgetEntryDocument = HydratedDocument<BudgetEntry>;
export const BudgetEntrySchema = SchemaFactory.createForClass(BudgetEntry);
