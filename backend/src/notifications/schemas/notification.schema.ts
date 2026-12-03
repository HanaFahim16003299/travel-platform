import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// Changed by Mohamed Hesham: ObjectId schema type (MongooseSchema.Types.ObjectId).
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  user: Types.ObjectId;

  @Prop({ type: String, required: true })
  type: string;

  @Prop({ type: String, required: true })
  title: string;

  @Prop({ type: String, required: true })
  message: string;

  @Prop({ type: String })
  referenceType?: string;

  @Prop({ type: String })
  referenceId?: string;

  @Prop({ type: Boolean, default: false })
  read: boolean;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ user: 1, read: 1, createdAt: -1 });
