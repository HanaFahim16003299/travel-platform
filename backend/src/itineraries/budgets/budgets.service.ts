// Added by Mohamed Hesham: ITN-14
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { AuthUser } from '../../auth/decorators.js';
import { ReferenceDataService } from '../../reference-data/reference-data.service.js';
import { assertSupportedCurrency } from '../currency/supported-currency.js';
import { BudgetEntry } from '../schemas/budget-entry.schema.js';
import { definedOnly } from '../shared/defined-only.js';
import { ItineraryAccess } from '../shared/itinerary-access.service.js';
import { CreateBudgetEntryDto, UpdateBudgetEntryDto } from './budget-entry.dto.js';

@Injectable()
export class BudgetsService {
  constructor(
    @InjectModel(BudgetEntry.name) private readonly model: Model<BudgetEntry>,
    private readonly access: ItineraryAccess,
    private readonly reference: ReferenceDataService,
  ) {}

  async add(user: AuthUser, itineraryId: string, dayId: string, dto: CreateBudgetEntryDto) {
    const ids = await this.access.loadDay(user, itineraryId, dayId);
    await assertSupportedCurrency(this.reference, dto.currency);
    return this.model.create({ ...dto, ...ids });
  }

  async update(user: AuthUser, id: string, dto: UpdateBudgetEntryDto) {
    const entry = await this.access.loadEntry(this.model, id, user, 'Budget entry');
    if (dto.currency !== undefined) await assertSupportedCurrency(this.reference, dto.currency);
    entry.set(definedOnly(dto));
    await entry.save();
    return entry;
  }

  async remove(user: AuthUser, id: string) {
    const entry = await this.access.loadEntry(this.model, id, user, 'Budget entry');
    await entry.deleteOne();
    return { deleted: true, id: String(entry._id) };
  }
}
