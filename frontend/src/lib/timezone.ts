// Date/time helpers with airport IANA time zones (S1, GEN-06).

const DEFAULT_TZ = 'UTC';

function safeTimeZone(timeZone?: string | null): string {
  if (!timeZone) return DEFAULT_TZ;
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return timeZone;
  } catch {
    return DEFAULT_TZ;
  }
}

export function formatInTimeZone(
  iso: string | Date,
  timeZone?: string | null,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  },
): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '';

  const tz = safeTimeZone(timeZone);
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: tz }).format(date);
}

export function formatTimeInZone(iso: string | Date, timeZone?: string | null): string {
  return formatInTimeZone(iso, timeZone, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDateInZone(iso: string | Date, timeZone?: string | null): string {
  return formatInTimeZone(iso, timeZone, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTimeZoneAbbreviation(iso: string | Date, timeZone?: string | null): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return DEFAULT_TZ;
  const tz = safeTimeZone(timeZone);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    timeZoneName: 'short',
  }).formatToParts(date);
  return parts.find((p) => p.type === 'timeZoneName')?.value ?? tz;
}

export function formatFlightLegTime(
  iso: string | Date,
  airportCode: string,
  timeZone?: string | null,
): string {
  const time = formatTimeInZone(iso, timeZone);
  const tz = getTimeZoneAbbreviation(iso, timeZone);
  return time ? `${time} (${airportCode} · ${tz})` : '';
}
