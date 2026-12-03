// Added by Mohamed Hesham: ACC-12
import { NotFoundException } from '@nestjs/common';
import type { Model, Types } from 'mongoose';
import { AccountStatus } from '../common/enums/index.js';
import type { User } from '../users/schemas/user.schema.js';

/** A deactivated user's posts, with their comments and likes, cannot be reached. */
export async function assertPostAuthorActive(
  users: Model<User>,
  authorId: Types.ObjectId,
) {
  if (await users.exists({ _id: authorId, status: AccountStatus.Deactivated }))
    throw new NotFoundException('Post not found');
}
