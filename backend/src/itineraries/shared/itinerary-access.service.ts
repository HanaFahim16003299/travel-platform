// Added by Mohamed Hesham: ITN-10, ITN-14, ITN-16 - one owner-only check for everything hanging off an itinerary.
import { Injectable, NotFoundException } from '@nestjs/common';
import { type Model, Types } from 'mongoose';
import type { AuthUser } from '../../auth/decorators.js';
import { findDayIndex, type DayInput } from '../domain/days.js';
import { assertObjectId } from './http-guards.js';
import { ItineraryStore } from './itinerary-store.service.js';

@Injectable()
export class ItineraryAccess {
  constructor(private readonly store: ItineraryStore) {}

  /** A day of MY itinerary, as the two ids a child document stores. */
  async loadDay(user: AuthUser, itineraryId: string, dayId: string) {
    const itinerary = await this.store.loadOwned(itineraryId, user);
    assertObjectId(dayId, 'dayId');
    if (findDayIndex(itinerary.days as unknown as DayInput[], dayId) === -1)
      throw new NotFoundException('Day not found in this itinerary');
    return { itineraryId: new Types.ObjectId(String(itinerary._id)), dayId: new Types.ObjectId(dayId) };
  }

  /** A child document (activity, budget entry, transport cost) whose itinerary is MINE. */
  async loadEntry<T extends { itineraryId: Types.ObjectId }>(model: Model<T>, id: string, user: AuthUser, label: string) {
    assertObjectId(id);
    const entry = await model.findById(id);
    if (!entry) throw new NotFoundException(`${label} not found`);
    await this.store.loadOwned(String(entry.get('itineraryId')), user);
    return entry;
  }
}
