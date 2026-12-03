// Added by Mohamed Hesham: ITN-18 - the cached rates: one document per base currency.
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema()
export class ExchangeRate {
  @Prop({ type: String, required: true, unique: true })
  base: string;

  @Prop({ type: Object, required: true })
  rates: Record<string, number>;

  /** The date of the rates, as given by the API (shown to the user). */
  @Prop({ type: Date, required: true })
  rateDate: Date;

  @Prop({ type: Date, required: true })
  fetchedAt: Date;
}

export const ExchangeRateSchema = SchemaFactory.createForClass(ExchangeRate);
