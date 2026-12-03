// Added by Mohamed Hesham: ITN-16
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { AuthUser } from '../../auth/decorators.js';
import { ReferenceDataService } from '../../reference-data/reference-data.service.js';
import { assertSupportedCurrency } from '../currency/supported-currency.js';
import { TransportCost } from '../schemas/transport-cost.schema.js';
import { definedOnly } from '../shared/defined-only.js';
import { ItineraryAccess } from '../shared/itinerary-access.service.js';
import { CreateTransportCostDto, UpdateTransportCostDto } from './transport-cost.dto.js';

@Injectable()
export class TransportCostsService {
  constructor(
    @InjectModel(TransportCost.name) private readonly model: Model<TransportCost>,
    private readonly access: ItineraryAccess,
    private readonly reference: ReferenceDataService,
  ) {}

  async add(user: AuthUser, itineraryId: string, dto: CreateTransportCostDto) {
    const ids = await this.access.loadDay(user, itineraryId, dto.dayId);
    await this.assertReferences(dto);
    return this.model.create({ ...dto, ...ids });
  }

  async update(user: AuthUser, id: string, dto: UpdateTransportCostDto) {
    const cost = await this.access.loadEntry(this.model, id, user, 'Transport cost');
    if (dto.dayId !== undefined) await this.access.loadDay(user, String(cost.get('itineraryId')), dto.dayId);
    await this.assertReferences(dto);
    cost.set(definedOnly(dto));
    await cost.save();
    return cost;
  }

  async remove(user: AuthUser, id: string) {
    const cost = await this.access.loadEntry(this.model, id, user, 'Transport cost');
    await cost.deleteOne();
    return { deleted: true, id: String(cost._id) };
  }

  /** Checks whichever of the currency and the two cities were sent. */
  private async assertReferences(dto: UpdateTransportCostDto) {
    if (dto.currency !== undefined) await assertSupportedCurrency(this.reference, dto.currency);
    for (const cityId of [dto.fromCityId, dto.toCityId]) {
      if (cityId !== undefined && !(await this.reference.cityExists(cityId)))
        throw new BadRequestException('Unknown city id');
    }
  }
}
