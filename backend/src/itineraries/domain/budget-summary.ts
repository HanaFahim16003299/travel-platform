// Added by Mohamed Hesham: ITN-14, ITN-09, ITN-07
// PURE: totals are computed from the current days on every read, so they can never be stale.
import { BudgetCategory } from '../itinerary.constants.js';
import { groupDaysByCity } from './city-groups.js';

export const INTERCITY_TRANSPORT = 'intercityTransport';
export type SummaryCategory = `${BudgetCategory}` | typeof INTERCITY_TRANSPORT;

export interface BudgetLine {
  dayId: string;
  category: SummaryCategory;
  amount: number;
  currency: string;
}

/** Amount in the target currency, or null when it cannot be converted. */
export type Convert = (amount: number, currency: string) => number | null;

type Day = Parameters<typeof groupDaysByCity>[0][number];
type Totals = Record<SummaryCategory, number>;
type Child = Record<string, any>;

/** The three child collections as one list: activity costs count under Activities (ITN-14). */
export function toBudgetLines(children: {
  budgetEntries?: Child[];
  activities?: Child[];
  transportCosts?: Child[];
}): BudgetLine[] {
  const line = (child: Child, category: SummaryCategory, amount: number): BudgetLine => ({
    dayId: String(child.dayId),
    category,
    amount,
    currency: child.currency,
  });
  return [
    ...(children.budgetEntries ?? []).map((e) => line(e, e.category, e.amount)),
    ...(children.activities ?? [])
      .filter((a) => typeof a.cost === 'number')
      .map((a) => line(a, BudgetCategory.Activities, a.cost)),
    ...(children.transportCosts ?? []).map((t) => line(t, INTERCITY_TRANSPORT, t.amount)),
  ];
}

export function summariseBudget(days: Day[], lines: BudgetLine[], convert: Convert) {
  const perDay = new Map<string, Totals>(days.map((d) => [String(d._id), emptyTotals()]));
  const unconverted = new Map<string, number>();

  for (const { dayId, category, amount, currency } of lines) {
    const totals = perDay.get(dayId);
    if (!totals) continue; // the day no longer exists
    const converted = convert(amount, currency);
    if (converted === null) unconverted.set(currency, (unconverted.get(currency) ?? 0) + amount);
    else totals[category] += converted;
  }

  const byCategory = emptyTotals();
  for (const totals of perDay.values()) {
    for (const key of Object.keys(byCategory) as SummaryCategory[]) byCategory[key] += totals[key];
  }
  const dayTotal = (dayId: string) => sum(Object.values(perDay.get(dayId)!));

  // rounded only here, after all the adding up
  return {
    total: round(sum(Object.values(byCategory))),
    byCategory: roundAll(byCategory),
    byDay: days.map((d) => ({
      dayId: String(d._id),
      dayNumber: d.dayNumber,
      date: d.date,
      total: round(dayTotal(String(d._id))),
      byCategory: roundAll(perDay.get(String(d._id))!),
    })),
    cityGroups: groupDaysByCity(days).map((group) => ({
      ...group,
      dayCount: group.dayIds.length,
      total: round(sum(group.dayIds.map(dayTotal))),
    })),
    unconverted: [...unconverted].map(([currency, amount]) => ({ currency, amount: round(amount) })),
  };
}

function emptyTotals(): Totals {
  return { food: 0, accommodation: 0, inCityTransport: 0, activities: 0, intercityTransport: 0 };
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const roundAll = (totals: Totals) =>
  Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, round(value)])) as Totals;
