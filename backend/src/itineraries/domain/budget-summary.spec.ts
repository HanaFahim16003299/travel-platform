// Added by Mohamed Hesham: ITN-14, ITN-09, ITN-07
import { describe, expect, it } from 'vitest';
import { type BudgetLine, summariseBudget, toBudgetLines } from './budget-summary.js';

const day = (id: string, cityId: string, dayNumber: number) => ({
  _id: id,
  cityId,
  dayNumber,
  date: new Date(Date.UTC(2026, 11, dayNumber)),
});
const days = [day('d1', 'berlin', 1), day('d2', 'berlin', 2), day('d3', 'munich', 3)];
const sameCurrencyOnly = (amount: number, currency: string) => (currency === 'EUR' ? amount : null);

const lines = toBudgetLines({
  budgetEntries: [{ dayId: 'd1', category: 'food', amount: 10.1, currency: 'EUR' }],
  activities: [
    { dayId: 'd2', cost: 5.2, currency: 'EUR' },
    { dayId: 'd2' }, // no cost
  ],
  transportCosts: [{ dayId: 'd3', amount: 40, currency: 'EUR' }],
});

describe('budget summary', () => {
  it('counts activity costs under activities and transport as intercity', () => {
    const summary = summariseBudget(days, lines, sameCurrencyOnly);
    expect(summary.total).toBe(55.3);
    expect(summary.byCategory).toEqual({
      food: 10.1,
      accommodation: 0,
      inCityTransport: 0,
      activities: 5.2,
      intercityTransport: 40,
    });
    expect(summary.byDay.map((d) => [d.dayNumber, d.total])).toEqual([[1, 10.1], [2, 5.2], [3, 40]]);
  });

  it('subtotals each city group with its day count', () => {
    const { cityGroups } = summariseBudget(days, lines, sameCurrencyOnly);
    expect(cityGroups.map((g) => [g.cityId, g.dayCount, g.total])).toEqual([['berlin', 2, 15.3], ['munich', 1, 40]]);
  });

  it('follows the current day order and ignores lines of deleted days', () => {
    const reordered = [day('d3', 'munich', 1), day('d1', 'berlin', 2)];
    const summary = summariseBudget(reordered, lines, sameCurrencyOnly);
    expect(summary.total).toBe(50.1);
    expect(summary.cityGroups.map((g) => [g.cityId, g.total])).toEqual([['munich', 40], ['berlin', 10.1]]);
  });

  it('never adds an amount it cannot convert; it reports it instead', () => {
    const foreign: BudgetLine[] = [
      { dayId: 'd1', category: 'food', amount: 100, currency: 'EGP' },
      { dayId: 'd2', category: 'food', amount: 50, currency: 'EGP' },
    ];
    const summary = summariseBudget(days, foreign, sameCurrencyOnly);
    expect(summary.total).toBe(0);
    expect(summary.unconverted).toEqual([{ currency: 'EGP', amount: 150 }]);
  });
});
