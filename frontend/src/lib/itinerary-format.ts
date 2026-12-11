// Itinerary formatting helpers: Hana Fahim
import { formatDate } from '@/lib/format-date';
import type { City, Itinerary } from '@/types/itinerary';

// "1,234.50 EUR". Built by hand so the server and the browser print the same text.
export function formatMoney(amount: number, currency: string): string {
  const [whole, cents] = amount.toFixed(2).split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents} ${currency}`;
}

// The value for <input type="date">: "2026-12-20".
export function toDateInput(iso: string): string {
  return iso.slice(0, 10);
}

export function formatDateRange(itinerary: Pick<Itinerary, 'startDate' | 'endDate'>): string {
  const start = formatDate(itinerary.startDate);
  return itinerary.endDate ? `${start} – ${formatDate(itinerary.endDate)}` : `From ${start}`;
}

export function cityNameMap(cities: City[]): Map<string, string> {
  return new Map(cities.map((city) => [city._id, city.name]));
}

// A city the reference data no longer knows still gets a readable label.
export function cityLabel(names: Map<string, string>, cityId: string): string {
  return names.get(cityId) ?? 'Unknown city';
}

const FALLBACK_ERROR = 'Something went wrong. Please try again.';

export function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR;
}
