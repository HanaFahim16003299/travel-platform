// ITN-28. PURE: turns an itinerary and its budget into the lines the PDF prints.
// No database, no Nest and no pdfkit here, so every rule below is easy to test.

type Plain = Record<string, any>;

export interface PdfActivity {
  /** "09:30  Burj Khalifa  (25.00 USD)" */
  line: string;
  description: string;
  photos: number;
}

export interface PdfDay {
  heading: string; // "Day 1 - Dubai"
  dateLine: string; // "15 Jun 2026"
  title?: string;
  notes?: string;
  activities: PdfActivity[];
  budget: string[];
  transport: string[];
  /** Day total in the user's preferred currency, e.g. "80.10 EUR". */
  total: string;
}

export interface PdfModel {
  title: string;
  description?: string;
  dateLine: string; // "15 Jun 2026 to 18 Jun 2026 (4 days)"
  countries: string; // "Egypt, United Arab Emirates" or "-"
  visibility: string;
  generatedLine: string;
  currency: string;
  rateLine?: string; // "Exchange rates of 2026-12-11" when amounts were converted
  total: string;
  categories: { label: string; amount: string }[];
  cityGroups: string[]; // "Dubai: days 1-2 (2 nights), 40.00 EUR"
  unconverted: string[]; // amounts that could not be converted
  days: PdfDay[];
}

export interface PdfInput {
  itinerary: Plain; // itinerary.toObject()
  children: {
    activities?: Plain[];
    budgetEntries?: Plain[];
    transportCosts?: Plain[];
  };
  summary: Plain; // BudgetSummaryService.summary()
  cityNames: Map<string, string>;
  countryNames: Map<string, string>;
  generatedAt: Date;
}

export const CATEGORY_LABELS: Record<string, string> = {
  food: 'Food',
  accommodation: 'Accommodation',
  inCityTransport: 'Transport in the city',
  activities: 'Activities',
  intercityTransport: 'Transport between cities',
};

export const formatMoney = (amount: number, currency: string) =>
  `${amount.toFixed(2)} ${currency}`;

/** "15 Jun 2026". Dates are stored at UTC midnight, so they are printed in UTC (no day shift). */
export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(date));
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The built-in PDF font only has Western European characters. Anything else (Arabic, Chinese, emoji)
 * would print as garbage, so it becomes "?" instead. Letters like a, u, e with accents and the euro sign are kept.
 */
export function printable(text: string | undefined | null): string {
  return String(text ?? '').replace(/[^\n\x20-\x7e -ÿ–—‘’“”•€]/gu, '?');
}

export function fileNameFor(title: string): string {
  const slug = String(title ?? '')
    .normalize('NFKD')
    .replace(/\P{ASCII}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return `itinerary-${slug || 'trip'}.pdf`;
}

/** Activities with a time come first in time order; the rest keep the order they were added in (same as the page). */
function sortActivities(activities: Plain[]): Plain[] {
  return [...activities].sort((a, b) =>
    (a.time ?? '99:99').localeCompare(b.time ?? '99:99'),
  );
}

export function buildPdfModel(input: PdfInput): PdfModel {
  const { itinerary, children, summary, cityNames, countryNames, generatedAt } =
    input;
  const currency: string = summary.currency;
  const days: Plain[] = itinerary.days ?? [];
  const cityName = (id: unknown) => cityNames.get(String(id)) ?? 'Unknown city';
  const byDay = new Map<string, Plain>(
    (summary.byDay ?? []).map((d: Plain) => [String(d.dayId), d]),
  );
  const forDay = (list: Plain[] | undefined, dayId: unknown) =>
    (list ?? []).filter((item) => String(item.dayId) === String(dayId));

  const dateLine = days.length
    ? `${formatDate(days[0].date)} to ${formatDate(days[days.length - 1].date)} (${plural(days.length, 'day')})`
    : `${formatDate(itinerary.startDate)} (no days yet)`;

  const countries = (itinerary.countryIds ?? [])
    .map((id: unknown) => countryNames.get(String(id)))
    .filter(Boolean)
    .join(', ');

  const pdfDays: PdfDay[] = days.map((day) => {
    const activities = sortActivities(
      forDay(children.activities, day._id),
    ).map<PdfActivity>((a) => ({
      line: [
        a.time,
        a.name,
        typeof a.cost === 'number'
          ? `(${formatMoney(a.cost, a.currency)})`
          : '',
      ]
        .filter(Boolean)
        .join('  '),
      description: a.description ?? '',
      photos: (a.images ?? []).length,
    }));
    const budget = forDay(children.budgetEntries, day._id).map(
      (e) =>
        `${CATEGORY_LABELS[e.category] ?? e.category}: ${formatMoney(e.amount, e.currency)}`,
    );
    const transport = forDay(children.transportCosts, day._id).map(
      (t) =>
        `${t.mode}, ${cityName(t.fromCityId)} to ${cityName(t.toCityId)}: ${formatMoney(t.amount, t.currency)}`,
    );
    return {
      heading: `Day ${day.dayNumber} - ${cityName(day.cityId)}`,
      dateLine: formatDate(day.date),
      title: day.title || undefined,
      notes: day.notes || undefined,
      activities,
      budget,
      transport,
      total: formatMoney(byDay.get(String(day._id))?.total ?? 0, currency),
    };
  });

  return {
    title: itinerary.title,
    description: itinerary.description || undefined,
    dateLine,
    countries: countries || '-',
    visibility: itinerary.visibility === 'public' ? 'Public' : 'Private',
    generatedLine: `Created on ${formatDate(generatedAt)}`,
    currency,
    rateLine: summary.rateDate
      ? `Converted with the exchange rates of ${summary.rateDate}`
      : undefined,
    total: formatMoney(summary.total ?? 0, currency),
    categories: Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
      label,
      amount: formatMoney(summary.byCategory?.[key] ?? 0, currency),
    })),
    cityGroups: (summary.cityGroups ?? []).map(
      (g: Plain) =>
        `${cityName(g.cityId)}: ${g.fromDay === g.toDay ? `day ${g.fromDay}` : `days ${g.fromDay}-${g.toDay}`} ` +
        `(${plural(g.nights, 'night')}), ${formatMoney(g.total, currency)}`,
    ),
    unconverted: (summary.unconverted ?? []).map(
      (u: Plain) =>
        `${formatMoney(u.amount, u.currency)} could not be converted and is not in the totals`,
    ),
    days: pdfDays,
  };
}
