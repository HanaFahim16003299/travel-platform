// Added by Mohamed Hesham: ITN-14, ITN-18
import { describe, expect, it, vi } from 'vitest';

vi.mock('../shared/itinerary-store.service.js', () => ({ ItineraryStore: class {} }));
vi.mock('../../exchange-rates/exchange-rates.service.js', () => ({ ExchangeRatesService: class {} }));
const { BudgetSummaryService } = await import('./budget-summary.service.js');

const user = { id: 'u1' } as never;
const days = [{ _id: 'd1', cityId: 'c1', dayNumber: 1, date: new Date('2026-12-20T00:00:00Z') }];
const rateDate = new Date('2026-12-03T00:00:00Z');

function setup(latest: unknown) {
  const store = {
    loadOwned: vi.fn().mockResolvedValue({ _id: 'i1', toObject: () => ({ days }) }),
    preferredCurrency: vi.fn().mockResolvedValue('EGP'),
    loadChildren: vi.fn().mockResolvedValue({
      budgetEntries: [
        { dayId: 'd1', category: 'food', amount: 10, currency: 'USD' },
        { dayId: 'd1', category: 'food', amount: 100, currency: 'EGP' },
      ],
    }),
  };
  return new BudgetSummaryService(store as never, { latest: vi.fn().mockResolvedValue(latest) } as never);
}

describe('BudgetSummaryService (ITN-18)', () => {
  it("converts to the user's preferred currency and shows the rate date", async () => {
    const summary = await setup({ rates: { USD: 1, EGP: 50 }, rateDate }).summary(user, 'i1');
    expect(summary).toMatchObject({ currency: 'EGP', rateDate, total: 600, unconverted: [] });
  });

  it('with no rates at all, totals only what needs no conversion and reports the rest', async () => {
    const summary = await setup(null).summary(user, 'i1');
    expect(summary).toMatchObject({ rateDate: null, total: 100, unconverted: [{ currency: 'USD', amount: 10 }] });
  });
});
