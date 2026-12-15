import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DAY1, DAY2, sampleInput } from './fixtures.spec-helper.js';

// The real classes pull in the Mongoose schemas, which Vitest cannot load; the service only needs their names.
vi.mock('../shared/itinerary-store.service.js', () => ({
  ItineraryStore: class {},
}));
vi.mock('../budgets/budget-summary.service.js', () => ({
  BudgetSummaryService: class {},
}));
vi.mock('../../reference-data/reference-data.service.js', () => ({
  ReferenceDataService: class {},
}));
const { ItineraryPdfService } = await import('./itinerary-pdf.service.js');

const user = { id: 'user-1' } as any;

function setup() {
  const input = sampleInput();
  const store = {
    loadOwned: vi
      .fn()
      .mockResolvedValue({ _id: 'it-1', toObject: () => input.itinerary }),
    loadChildren: vi.fn().mockResolvedValue(input.children),
  };
  const budgetSummary = { summary: vi.fn().mockResolvedValue(input.summary) };
  const reference = {
    cityNames: vi.fn().mockResolvedValue(input.cityNames),
    countryNames: vi.fn().mockResolvedValue(input.countryNames),
  };
  const service = new ItineraryPdfService(
    store as any,
    budgetSummary as any,
    reference as any,
  );
  return { service, store, budgetSummary, reference };
}

describe('ITN-28 ItineraryPdfService', () => {
  it('returns a PDF and a file name made from the title', async () => {
    const { service } = setup();
    const result = await service.build(user, 'it-1');
    expect(result.filename).toBe('itinerary-cairo-and-dubai.pdf');
    expect(result.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it('loads the itinerary as its owner and takes the totals from the budget summary', async () => {
    const { service, store, budgetSummary } = setup();
    await service.build(user, 'it-1');
    expect(store.loadOwned).toHaveBeenCalledWith('it-1', user);
    expect(budgetSummary.summary).toHaveBeenCalledWith(user, 'it-1');
    expect(store.loadChildren).toHaveBeenCalledWith('it-1');
  });

  it('asks for the names of the day cities, the transport cities and the countries', async () => {
    const { service, reference } = setup();
    await service.build(user, 'it-1');
    const cityIds = reference.cityNames.mock.calls[0][0] as string[];
    expect(cityIds).toEqual(
      expect.arrayContaining(['city-cairo', 'city-dubai']),
    );
    expect(reference.countryNames).toHaveBeenCalledWith([
      'country-eg',
      'country-ae',
    ]);
    expect(DAY1).not.toBe(DAY2);
  });

  it("refuses another user's itinerary (403) and a missing one (404) without building anything", async () => {
    const { service, store, budgetSummary } = setup();
    store.loadOwned.mockRejectedValueOnce(
      new ForbiddenException('You do not have access to this resource'),
    );
    await expect(service.build(user, 'it-1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    store.loadOwned.mockRejectedValueOnce(
      new NotFoundException('Itinerary not found'),
    );
    await expect(service.build(user, 'it-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(budgetSummary.summary).not.toHaveBeenCalled();
  });
});
