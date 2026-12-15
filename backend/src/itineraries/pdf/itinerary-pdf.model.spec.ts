import { describe, expect, it } from 'vitest';
import {
  buildPdfModel,
  fileNameFor,
  formatDate,
  formatMoney,
  printable,
} from './itinerary-pdf.model.js';
import { DAY1, sampleInput } from './fixtures.spec-helper.js';

describe('ITN-28 PDF model: formatting helpers', () => {
  it('prints dates in UTC so a stored UTC-midnight date never shifts to the day before', () => {
    expect(formatDate(new Date('2026-06-15T00:00:00.000Z'))).toBe(
      '15 Jun 2026',
    );
    expect(formatDate('2026-01-01T00:00:00.000Z')).toBe('1 Jan 2026');
  });

  it('prints money with two decimals and the currency code', () => {
    expect(formatMoney(12.5, 'EUR')).toBe('12.50 EUR');
    expect(formatMoney(0, 'USD')).toBe('0.00 USD');
  });

  it('keeps Western European letters and the euro sign, and replaces other characters with ?', () => {
    expect(printable('Café München 20€')).toBe('Café München 20€');
    expect(printable('رحلة القاهرة')).toBe('???? ???????');
    expect(printable('Trip 😀')).toBe('Trip ?');
    expect(printable(undefined)).toBe('');
  });

  it('keeps line breaks in notes', () => {
    expect(printable('line 1\nline 2')).toBe('line 1\nline 2');
  });

  it('makes a safe file name from the title', () => {
    expect(fileNameFor('Cairo & Dubai: 2026!')).toBe(
      'itinerary-cairo-dubai-2026.pdf',
    );
    expect(fileNameFor('Café trip')).toBe('itinerary-cafe-trip.pdf');
    expect(fileNameFor('رحلة')).toBe('itinerary-trip.pdf');
    expect(fileNameFor('"; rm -rf /')).toBe('itinerary-rm-rf.pdf');
    expect(fileNameFor('x'.repeat(200)).length).toBeLessThanOrEqual(
      'itinerary-.pdf'.length + 50,
    );
  });
});

describe('ITN-28 PDF model: buildPdfModel', () => {
  it('describes the trip: dates, day count, countries and visibility', () => {
    const model = buildPdfModel(sampleInput());
    expect(model.title).toBe('Cairo and Dubai');
    expect(model.dateLine).toBe('15 Jun 2026 to 16 Jun 2026 (2 days)');
    expect(model.countries).toBe('Egypt, United Arab Emirates');
    expect(model.visibility).toBe('Private');
    expect(model.generatedLine).toBe('Created on 15 Dec 2026');
  });

  it('uses a dash for countries and says there are no days when the itinerary is empty', () => {
    const input = sampleInput();
    input.itinerary.days = [];
    input.itinerary.countryIds = [];
    const model = buildPdfModel(input);
    expect(model.countries).toBe('-');
    expect(model.dateLine).toBe('15 Jun 2026 (no days yet)');
    expect(model.days).toEqual([]);
  });

  it('shows "1 day" (singular) for a one-day itinerary', () => {
    const input = sampleInput();
    input.itinerary.days = [input.itinerary.days[0]];
    expect(buildPdfModel(input).dateLine).toBe(
      '15 Jun 2026 to 15 Jun 2026 (1 day)',
    );
  });

  it('names each day with its city and falls back when the city is unknown', () => {
    const input = sampleInput();
    input.cityNames = new Map([['city-cairo', 'Cairo']]);
    const [day1, day2] = buildPdfModel(input).days;
    expect(day1.heading).toBe('Day 1 - Cairo');
    expect(day2.heading).toBe('Day 2 - Unknown city');
    expect(day2.title).toBe('Skyline day');
    expect(day1.notes).toBe('Arrive late');
  });

  it('lists activities with a time first (in time order), then the others, with cost and photo count', () => {
    const [day1] = buildPdfModel(sampleInput()).days;
    expect(day1.activities.map((a) => a.line)).toEqual([
      '09:30  Pyramids',
      'Dinner  (30.00 USD)',
    ]);
    expect(day1.activities[0].photos).toBe(2);
    expect(day1.activities[1].photos).toBe(0);
  });

  it('puts every item on its own day only', () => {
    const [day1, day2] = buildPdfModel(sampleInput()).days;
    expect(day1.budget).toEqual(['Food: 12.50 USD']);
    expect(day1.transport).toEqual([]);
    expect(day2.activities).toEqual([]);
    expect(day2.transport).toEqual(['Flight, Cairo to Dubai: 200.00 USD']);
  });

  it('takes the day totals and the grand total from the budget summary', () => {
    const model = buildPdfModel(sampleInput());
    expect(model.total).toBe('242.50 USD');
    expect(model.days.map((d) => d.total)).toEqual(['42.50 USD', '200.00 USD']);
    expect(model.categories).toContainEqual({
      label: 'Transport between cities',
      amount: '200.00 USD',
    });
    expect(model.categories).toHaveLength(5);
  });

  it('shows 0.00 for a day the summary does not know', () => {
    const input = sampleInput();
    input.summary.byDay = [];
    expect(buildPdfModel(input).days[0].total).toBe('0.00 USD');
  });

  it('describes the city groups with nights and subtotal', () => {
    const input = sampleInput();
    input.summary.cityGroups = [
      { cityId: 'city-cairo', fromDay: 1, toDay: 3, nights: 3, total: 90 },
    ];
    expect(buildPdfModel(input).cityGroups).toEqual([
      'Cairo: days 1-3 (3 nights), 90.00 USD',
    ]);
    expect(buildPdfModel(sampleInput()).cityGroups[0]).toBe(
      'Cairo: day 1 (1 night), 42.50 USD',
    );
  });

  it('mentions the rate date only when amounts were converted, and lists amounts that could not be converted', () => {
    expect(buildPdfModel(sampleInput()).rateLine).toBeUndefined();
    const input = sampleInput();
    input.summary.rateDate = '2026-12-11';
    input.summary.unconverted = [{ currency: 'XYZ', amount: 5 }];
    const model = buildPdfModel(input);
    expect(model.rateLine).toBe(
      'Converted with the exchange rates of 2026-12-11',
    );
    expect(model.unconverted).toEqual([
      '5.00 XYZ could not be converted and is not in the totals',
    ]);
  });

  it('shows public itineraries as Public', () => {
    const input = sampleInput();
    input.itinerary.visibility = 'public';
    expect(buildPdfModel(input).visibility).toBe('Public');
  });

  it('ignores items of a day that does not exist', () => {
    const input = sampleInput();
    input.children.activities = [
      { dayId: 'gone', name: 'Ghost', description: '', images: [] },
    ];
    expect(
      buildPdfModel(input).days.every((d) => d.activities.length === 0),
    ).toBe(true);
    expect(DAY1).toBe('day-1');
  });
});
