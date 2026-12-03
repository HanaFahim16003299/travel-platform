import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// Changed by Mohamed Hesham: ObjectId schema type (MongooseSchema.Types.ObjectId).
import { HydratedDocument, Types, Schema as MongooseSchema } from 'mongoose';
import { User } from '../../users/schemas/user.schema.js';
import { Post } from './post.schema.js';

export type LikeDocument = HydratedDocument<Like>;

// BLG-06
@Schema({ timestamps: true })
export class Like {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: User.name, required: true })
  userId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: Post.name, required: true })
  postId: Types.ObjectId;
}

export const LikeSchema = SchemaFactory.createForClass(Like);

LikeSchema.index({ userId: 1, postId: 1 }, { unique: true });
