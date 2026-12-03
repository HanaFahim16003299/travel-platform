// Added by Mohamed Hesham: FLT-03 - airport local date-times <-> UTC. Pure functions.
import { BadRequestException } from '@nestjs/common';

const HAS_OFFSET = /[T ]\d{2}.*(Z|[+-]\d{2}(:?\d{2})?)$/i;
const LOCAL_DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

/** The wall-clock time an instant shows in a zone, expressed as if it were UTC. */
function wallClock(instant: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(instant))
      .map(({ type, value }) => [type, value]),
  );
  return Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
}

function invalidDateTime(): never {
  throw new BadRequestException(
    'Flight times must be valid date-times, for example 2027-01-15T10:30',
  );
}

/** A value with an offset is already absolute; without one it is the airport's local time. */
export function airportTimeToUtc(value: string, timeZone: string): Date {
  if (HAS_OFFSET.test(value)) {
    const instant = new Date(value);
    return Number.isNaN(instant.getTime()) ? invalidDateTime() : instant;
  }
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) invalidDateTime();
  const [year, month, day, hour, minute, second] = match
    .slice(1)
    .map((part) => Number(part ?? 0));
  const target = Date.UTC(year, month - 1, day, hour, minute, second);
  if (new Date(target).toISOString().slice(0, 10) !== value.slice(0, 10))
    invalidDateTime();
  let instant = target;
  for (let attempt = 0; attempt < 3; attempt += 1)
    instant += target - wallClock(instant, timeZone);
  return new Date(instant);
}

/** YYYY-MM-DD as seen on a calendar at the airport. */
export function localDateOf(instant: Date, timeZone: string): string {
  return new Date(wallClock(instant.getTime(), timeZone))
    .toISOString()
    .slice(0, 10);
}

/** "YYYY-MM-DD HH:mm" as a clock at the airport shows it. */
export function localDateTimeOf(instant: Date, timeZone: string): string {
  return new Date(wallClock(instant.getTime(), timeZone))
    .toISOString()
    .slice(0, 16)
    .replace('T', ' ');
}
