import { describe, expect, it } from 'vitest';
import { buildPdfModel } from './itinerary-pdf.model.js';
import { renderItineraryPdf } from './itinerary-pdf.renderer.js';
import { sampleInput } from './fixtures.spec-helper.js';

const pageCount = (pdf: Buffer) =>
  (pdf.toString('latin1').match(/\/Type \/Page\b(?!s)/g) ?? []).length;

describe('ITN-28 PDF renderer', () => {
  it('produces a real PDF file', async () => {
    const pdf = await renderItineraryPdf(buildPdfModel(sampleInput()));
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdf.subarray(-6).toString('latin1')).toContain('%%EOF');
    expect(pdf.length).toBeGreaterThan(1000);
    expect(pageCount(pdf)).toBe(1);
  });

  it('draws an empty itinerary without failing', async () => {
    const input = sampleInput();
    input.itinerary.days = [];
    const pdf = await renderItineraryPdf(buildPdfModel(input));
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it('adds pages for a long itinerary (60 days, the maximum)', async () => {
    const input = sampleInput();
    input.itinerary.days = Array.from({ length: 60 }, (_, i) => ({
      _id: `d${i}`,
      cityId: 'city-cairo',
      dayNumber: i + 1,
      date: new Date(Date.UTC(2026, 5, 15 + i)),
      notes: 'Notes '.repeat(20),
    }));
    input.children = { activities: [], budgetEntries: [], transportCosts: [] };
    const pdf = await renderItineraryPdf(buildPdfModel(input));
    expect(pageCount(pdf)).toBeGreaterThan(3);
  });

  it('survives very long text and characters the font cannot print', async () => {
    const input = sampleInput();
    input.itinerary.title = 'رحلة '.repeat(40);
    input.itinerary.description = 'x'.repeat(5000);
    const pdf = await renderItineraryPdf(buildPdfModel(input));
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });
});
