// ITN-28: builds the PDF of one of the user's own itineraries.
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../auth/decorators.js';
import { ReferenceDataService } from '../../reference-data/reference-data.service.js';
import { BudgetSummaryService } from '../budgets/budget-summary.service.js';
import { ItineraryStore } from '../shared/itinerary-store.service.js';
import { buildPdfModel, fileNameFor } from './itinerary-pdf.model.js';
import { renderItineraryPdf } from './itinerary-pdf.renderer.js';

@Injectable()
export class ItineraryPdfService {
  constructor(
    private readonly store: ItineraryStore,
    private readonly budgetSummary: BudgetSummaryService,
    private readonly reference: ReferenceDataService,
  ) {}

  /** Owner only: 400 bad id, 404 missing, 403 not yours (all raised by store.loadOwned). */
  async build(
    user: AuthUser,
    id: string,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const itinerary = await this.store.loadOwned(id, user);
    const plain = itinerary.toObject() as Record<string, any>;
    const [children, summary] = await Promise.all([
      this.store.loadChildren(itinerary._id),
      this.budgetSummary.summary(user, id),
    ]);

    const cityIds = [
      ...(plain.days ?? []).map((d: Record<string, any>) => d.cityId),
      ...((children.transportCosts ?? []) as Record<string, any>[]).flatMap(
        (t) => [t.fromCityId, t.toCityId],
      ),
    ];
    const [cityNames, countryNames] = await Promise.all([
      this.reference.cityNames(cityIds),
      this.reference.countryNames(plain.countryIds ?? []),
    ]);

    const model = buildPdfModel({
      itinerary: plain,
      children: children as any,
      summary,
      cityNames,
      countryNames,
      generatedAt: new Date(),
    });
    return {
      buffer: await renderItineraryPdf(model),
      filename: fileNameFor(plain.title),
    };
  }
}
