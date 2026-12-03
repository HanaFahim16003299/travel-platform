// Added by Mohamed Hesham: ITN-14, ITN-09, ITN-07, ITN-18
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../../auth/decorators.js';
import { convertAmount } from '../../exchange-rates/convert-amount.js';
import { ExchangeRatesService } from '../../exchange-rates/exchange-rates.service.js';
import { summariseBudget, toBudgetLines } from '../domain/budget-summary.js';
import { ItineraryStore } from '../shared/itinerary-store.service.js';

@Injectable()
export class BudgetSummaryService {
  constructor(
    private readonly store: ItineraryStore,
    private readonly exchangeRates: ExchangeRatesService,
  ) {}

  async summary(user: AuthUser, itineraryId: string) {
    const itinerary = await this.store.loadOwned(itineraryId, user);
    const currency = await this.store.preferredCurrency(user.id);
    const lines = toBudgetLines(await this.store.loadChildren(itinerary._id));
    // no foreign amounts -> no need for rates at all
    const latest = lines.some((l) => l.currency !== currency) ? await this.exchangeRates.latest() : null;
    const convert = (amount: number, from: string) => convertAmount(amount, from, currency, latest?.rates);
    return { currency, rateDate: latest?.rateDate ?? null, ...summariseBudget(itinerary.toObject().days, lines, convert) };
  }
}
