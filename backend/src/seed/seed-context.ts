import type { INestApplicationContext, Type } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { createHash } from 'node:crypto';
import { Types } from 'mongoose';
import type { Connection, Model } from 'mongoose';
import type { AuthUser } from '../auth/decorators.js';
import { User } from '../users/schemas/user.schema.js';
import { referenceObjectId } from '../reference-data/reference-ids.js';
import type { ReferenceKind } from '../reference-data/reference-ids.js';
import { dateFrom, dayFrom } from './seed-dates.js';

/** The same _id for the same seed id on every run, so steps can point at each other's records. */
export function seedId(key: string): Types.ObjectId {
  return new Types.ObjectId(createHash('sha1').update(`seed:${key}`).digest('hex').slice(0, 24));
}

/** What every step needs: the running Nest app, the evaluation date and short lookups. */
export class SeedContext {
  constructor(
    readonly app: INestApplicationContext,
    readonly date: string,
  ) {}

  get connection(): Connection {
    return this.app.get<Connection>(getConnectionToken(), { strict: false });
  }

  model<T>(schemaClass: Type<T>): Model<T> {
    return this.app.get<Model<T>>(getModelToken(schemaClass.name), { strict: false });
  }

  service<T>(serviceClass: Type<T>): T {
    return this.app.get(serviceClass, { strict: false });
  }

  ref(kind: ReferenceKind, key: string): Types.ObjectId {
    return referenceObjectId(kind, key);
  }

  day(offset: number): Date {
    return dayFrom(this.date, offset);
  }

  dateText(offset: number): string {
    return dateFrom(this.date, offset);
  }

  /** The logged-in user object the services expect, for a seeded account. */
  async actor(key: string): Promise<AuthUser> {
    const user = await this.model(User).findById(seedId(key)).lean();
    if (!user) throw new Error(`${key} is not seeded yet: run "npm run seed" first`);
    return { id: String(user._id), email: user.email, role: user.role, mustChangePassword: false };
  }
}
