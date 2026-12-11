// Itinerary constants: Hana Fahim
import type { BudgetCategory, SummaryCategory } from '@/types/itinerary';

export const BUDGET_CATEGORIES: { value: BudgetCategory; label: string }[] = [
  { value: 'food', label: 'Food' },
  { value: 'accommodation', label: 'Accommodation' },
  { value: 'inCityTransport', label: 'Transport in the city' },
  { value: 'activities', label: 'Activities' },
];

// The summary has one more category than a budget entry: the cost of travelling between cities.
export const SUMMARY_CATEGORY_LABELS: Record<SummaryCategory, string> = {
  food: 'Food',
  accommodation: 'Accommodation',
  inCityTransport: 'Transport in the city',
  activities: 'Activities',
  intercityTransport: 'Transport between cities',
};

export const SUMMARY_CATEGORIES = Object.keys(SUMMARY_CATEGORY_LABELS) as SummaryCategory[];

// ITN-12 / GEN-08: JPG or PNG, at most 5 MB each, at most 5 per activity.
export const IMAGE_TYPES = ['image/jpeg', 'image/png'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_ACTIVITY = 5;
