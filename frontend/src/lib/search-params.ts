// Search params helpers: Mohamed Hesham

// A param repeated in the URL (?tag=a&tag=b) arrives as an array; the first value wins.
export function firstValue(value: string | string[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  return (first ?? '').trim();
}

// A positive whole number, or null for anything else (abc, 0, -1, 1.5, 1e3).
export function parsePositiveInteger(text: string): number | null {
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

// In a query string a bad page number just means page 1.
export function parsePage(value: string | string[] | undefined): number {
  return parsePositiveInteger(firstValue(value)) ?? 1;
}
