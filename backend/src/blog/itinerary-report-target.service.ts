// Added by Mohamed Hesham: GEN-09, GEN-10
import { Injectable, NotFoundException } from '@nestjs/common';
import { ItineraryModerationService } from '../itineraries/moderation/itinerary-moderation.service.js';
import { ItineraryStore } from '../itineraries/shared/itinerary-store.service.js';
import type { ModerationTarget } from './moderation-target.js';

/** Adapts the itinerary module's moderation methods to the report service. */
@Injectable()
export class ItineraryReportTarget implements ModerationTarget {
  constructor(
    private readonly moderation: ItineraryModerationService,
    private readonly store: ItineraryStore,
  ) {}

  assertReportable(id: string) {
    return this.moderation.assertReportable(id);
  }

  async describe(id: string) {
    const itinerary = await this.store.model.findById(id).lean();
    if (!itinerary) return null;
    return {
      id: String(itinerary._id),
      type: 'itinerary',
      title: itinerary.title,
      description: itinerary.description,
      days: itinerary.days,
      authorId: String(itinerary.ownerId),
      visibility: itinerary.visibility,
      hidden: itinerary.hidden,
    };
  }

  async setHidden(id: string) {
    const authorId = await this.authorOf(id);
    await this.moderation.setHidden(id, true);
    return authorId;
  }

  async remove(id: string) {
    const authorId = await this.authorOf(id);
    await this.moderation.remove(id);
    return authorId;
  }

  private async authorOf(id: string) {
    const itinerary = await this.store.model.findById(id).select('ownerId').lean();
    if (!itinerary) throw new NotFoundException('Itinerary not found');
    return String(itinerary.ownerId);
  }
}
