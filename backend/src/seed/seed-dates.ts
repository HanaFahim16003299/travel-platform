// PURE date helpers. D = the evaluation date, as YYYY-MM-DD.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Today's calendar date in Egypt. */
export const todayInCairo = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(now);

export function parseEvaluationDate(value: string | undefined, today = todayInCairo()): string {
  if (value === undefined) return today;
  const date = new Date(`${value}T00:00:00Z`);
  if (!DATE_ONLY.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value)
    throw new Error(`--date must be a real date as YYYY-MM-DD (got "${value}")`);
  if (value < today) throw new Error(`--date cannot be in the past (got ${value}, today is ${today})`);
  return value;
}

/** D plus or minus some days, as UTC midnight (how nights and itinerary days are stored). */
export function dayFrom(d: string, offset: number): Date {
  const date = new Date(`${d}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

export const dateFrom = (d: string, offset: number) => dayFrom(d, offset).toISOString().slice(0, 10);
