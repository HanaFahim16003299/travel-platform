// Public itinerary data helpers: Habiba Karim (IT3, ITN-20, ITN-21)
import { cache } from 'react';
import { api, ApiError, type Paginated } from '@/lib/api';
import type { BudgetCategory, BudgetEntry, ItineraryDay, TransportCost } from '@/types/itinerary';
import type { PublicItinerary, PublicItinerarySummary } from '@/types/public-itinerary';

// How long a public itinerary page is reused before it is rebuilt (ISR).
export const PUBLIC_REVALIDATE_SECONDS = 300;
export const PUBLIC_PAGE_SIZE = 10;

// Search is different for every query, so it is read on every request.
export function searchPublicItineraries(query: URLSearchParams) {
  return api<Paginated<PublicItinerarySummary>>(`/itineraries/public/search?${query}`, { cache: 'no-store' });
}

// cache() makes the page and its metadata share one request. A private, hidden or unknown
// itinerary is a 404 on the backend (it never reveals that a private id exists), so null = "show the 404 page".
export const getPublicItinerary = cache(async (id: string): Promise<PublicItinerary | null> => {
  try {
    return await api<PublicItinerary>(`/itineraries/public/${encodeURIComponent(id)}`, {
      next: { revalidate: PUBLIC_REVALIDATE_SECONDS },
    });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) return null;
    throw error;
  }
});

// City ids in trip order, without repeats.
export function uniqueCityIds(days: Pick<ItineraryDay, 'cityId'>[]): string[] {
  return [...new Set(days.map((day) => day.cityId))];
}

export const BUDGET_LABELS: Record<BudgetCategory | 'intercityTransport', string> = {
  food: 'Food',
  accommodation: 'Accommodation',
  inCityTransport: 'Local transport',
  activities: 'Activities',
  intercityTransport: 'Intercity transport',
};

export interface CurrencyBudget {
  currency: string;
  total: number;
  rows: { key: keyof typeof BUDGET_LABELS; label: string; amount: number }[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// One block per currency, because the public page shows amounts as the author entered them
// (no exchange-rate conversion for visitors).
export function summarizeBudget(entries: BudgetEntry[] = [], transports: TransportCost[] = []): CurrencyBudget[] {
  const byCurrency = new Map<string, Map<keyof typeof BUDGET_LABELS, number>>();
  const add = (currency: string, key: keyof typeof BUDGET_LABELS, amount: number) => {
    const categories = byCurrency.get(currency) ?? new Map();
    categories.set(key, (categories.get(key) ?? 0) + amount);
    byCurrency.set(currency, categories);
  };
  for (const entry of entries) add(entry.currency, entry.category, entry.amount);
  for (const transport of transports) add(transport.currency, 'intercityTransport', transport.amount);

  return [...byCurrency.entries()]
    .map(([currency, categories]) => {
      const rows = (Object.keys(BUDGET_LABELS) as (keyof typeof BUDGET_LABELS)[])
        .filter((key) => categories.has(key))
        .map((key) => ({ key, label: BUDGET_LABELS[key], amount: round2(categories.get(key)!) }));
      return { currency, total: round2(rows.reduce((sum, row) => sum + row.amount, 0)), rows };
    })
    .sort((a, b) => a.currency.localeCompare(b.currency));
}

// A short sentence for search engines and link previews when the author wrote no description.
export function describeTrip(itinerary: Pick<PublicItinerarySummary, 'dayCount' | 'owner'>, cityNames: string[]): string {
  const days = `${itinerary.dayCount}-day trip`;
  const where = cityNames.length ? ` through ${cityNames.slice(0, 3).join(', ')}` : '';
  const by = itinerary.owner?.name ? ` by ${itinerary.owner.name}` : '';
  return `${days}${where}${by}. Read the plan and copy it into your own itineraries.`;
}
