// Added by Mohamed Hesham: ITN-10, ITN-12
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { AuthUser } from '../../auth/decorators.js';
import { ReferenceDataService } from '../../reference-data/reference-data.service.js';
import { assertSupportedCurrency } from '../currency/supported-currency.js';
import { Activity } from '../schemas/activity.schema.js';
import { definedOnly } from '../shared/defined-only.js';
import { ItineraryAccess } from '../shared/itinerary-access.service.js';
import { CreateActivityDto, UpdateActivityDto } from './activity.dto.js';
import { deleteUnreferencedImages } from './activity-image-files.js';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectModel(Activity.name) private readonly model: Model<Activity>,
    private readonly access: ItineraryAccess,
    private readonly reference: ReferenceDataService,
  ) {}

  async add(user: AuthUser, itineraryId: string, dayId: string, dto: CreateActivityDto) {
    const ids = await this.access.loadDay(user, itineraryId, dayId);
    const price = await this.price(dto.cost, dto.currency);
    return this.model.create({ ...dto, ...price, ...ids });
  }

  async update(user: AuthUser, id: string, dto: UpdateActivityDto) {
    const activity = await this.access.loadEntry(this.model, id, user, 'Activity');
    const cost = dto.cost === undefined ? activity.cost : dto.cost;
    // Added by Mohamed Hesham: ITN-10 - say so instead of silently dropping the currency.
    if (dto.currency && dto.cost === undefined && (cost === undefined || cost === null))
      throw new BadRequestException('cost is required when there is a currency');
    const price = await this.price(cost, dto.currency ?? activity.currency);
    activity.set({ ...definedOnly(dto), ...price });
    await activity.save();
    return activity;
  }

  async remove(user: AuthUser, id: string) {
    const activity = await this.access.loadEntry(this.model, id, user, 'Activity');
    await activity.deleteOne();
    await deleteUnreferencedImages(this.model, activity.images ?? []);
    return { deleted: true, id: String(activity._id) };
  }

  /** cost and currency travel together: no cost -> neither is stored. */
  private async price(cost?: number | null, currency?: string | null) {
    if (cost === undefined || cost === null) return { cost: undefined, currency: undefined };
    if (!currency) throw new BadRequestException('currency is required when there is a cost');
    await assertSupportedCurrency(this.reference, currency);
    return { cost, currency };
  }
}
