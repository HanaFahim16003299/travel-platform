// Itinerary types: Hana Fahim
// The generated api.d.ts has no response bodies, so these are written from the backend source
// (backend/src/itineraries). Dates arrive as ISO strings.

export type Visibility = 'private' | 'public';

export interface Country {
  _id: string;
  code: string;
  name: string;
  currency: string;
}

export interface City {
  _id: string;
  key: string;
  name: string;
  countryCode: string;
}

export interface ItineraryDay {
  _id: string;
  cityId: string;
  dayNumber: number;
  // UTC midnight of the day.
  date: string;
  title?: string;
  notes?: string;
}

// Consecutive days in the same city (ITN-09). Computed by the backend on every read.
export interface CityGroup {
  cityId: string;
  fromDay: number;
  toDay: number;
  startDate: string;
  endDate: string;
  nights: number;
  dayIds: string[];
}

export interface Activity {
  _id: string;
  itineraryId: string;
  dayId: string;
  name: string;
  description: string;
  // "HH:mm", local to the day's city.
  time?: string;
  cost?: number;
  // Set exactly when cost is set.
  currency?: string;
  // Paths such as "/uploads/<file>".
  images: string[];
}

export type BudgetCategory = 'food' | 'accommodation' | 'inCityTransport' | 'activities';

export interface BudgetEntry {
  _id: string;
  itineraryId: string;
  dayId: string;
  category: BudgetCategory;
  amount: number;
  currency: string;
}

export interface TransportCost {
  _id: string;
  itineraryId: string;
  dayId: string;
  mode: string;
  fromCityId: string;
  toCityId: string;
  amount: number;
  currency: string;
}

// One row of "my itineraries" (GET /itineraries). The list carries the days too.
export interface Itinerary {
  _id: string;
  ownerId: string;
  title: string;
  description?: string;
  countryIds: string[];
  // UTC midnight of day 1.
  startDate: string;
  endDate: string | null;
  visibility: Visibility;
  publishedAt?: string;
  hidden: boolean;
  dayCount: number;
  days: ItineraryDay[];
  cityGroups: CityGroup[];
  createdAt: string;
  updatedAt: string;
}

// GET /itineraries/:id also carries what hangs off the itinerary.
export interface ItineraryDetail extends Itinerary {
  activities?: Activity[];
  budgetEntries?: BudgetEntry[];
  transportCosts?: TransportCost[];
}

export type SummaryCategory = BudgetCategory | 'intercityTransport';
export type CategoryTotals = Record<SummaryCategory, number>;

// GET /itineraries/:id/budget-summary. Every amount is in `currency` (the user's preferred one).
export interface BudgetSummary {
  currency: string;
  // Date of the exchange rates used, or null when no conversion was needed.
  rateDate: string | null;
  total: number;
  byCategory: CategoryTotals;
  byDay: { dayId: string; dayNumber: number; date: string; total: number; byCategory: CategoryTotals }[];
  cityGroups: (CityGroup & { dayCount: number; total: number })[];
  // Amounts that could not be converted, still in their own currency.
  unconverted: { currency: string; amount: number }[];
}
