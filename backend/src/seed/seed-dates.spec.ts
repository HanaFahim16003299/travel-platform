import { describe, expect, it } from 'vitest';
import { dateFrom, dayFrom, parseEvaluationDate, todayInCairo } from './seed-dates.js';

describe('seed dates', () => {
  it('moves across months and years', () => {
    expect(dateFrom('2026-12-30', 5)).toBe('2027-01-04');
    expect(dateFrom('2027-03-01', -1)).toBe('2027-02-28');
    expect(dayFrom('2026-12-30', 0)).toEqual(new Date('2026-12-30T00:00:00Z'));
  });

  it('uses the date in Egypt, not in UTC', () => {
    expect(todayInCairo(new Date('2026-12-17T22:30:00Z'))).toBe('2026-12-18');
  });

  it('defaults to today and rejects bad or past dates', () => {
    expect(parseEvaluationDate(undefined, '2026-12-17')).toBe('2026-12-17');
    expect(parseEvaluationDate('2027-01-05', '2026-12-17')).toBe('2027-01-05');
    for (const bad of ['2027-02-30', '05/01/2027', '2026-12-16'])
      expect(() => parseEvaluationDate(bad, '2026-12-17')).toThrow('--date');
  });
});
