// Added by Mohamed Hesham: ITN-10, ITN-14, ITN-16
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

vi.mock('./itinerary-store.service.js', () => ({ ItineraryStore: class {} }));
const { ItineraryAccess } = await import('./itinerary-access.service.js');

const ITINERARY = '507f1f77bcf86cd799439011';
const DAY = '507f1f77bcf86cd799439012';
const user = { id: 'u1' } as never;

function setup(loadOwned = vi.fn().mockResolvedValue({ _id: ITINERARY, days: [{ _id: DAY }] })) {
  return { loadOwned, access: new ItineraryAccess({ loadOwned } as never) };
}

describe('ItineraryAccess', () => {
  it('returns the ids of a day of my itinerary', async () => {
    const result = await setup().access.loadDay(user, ITINERARY, DAY);
    expect(String(result.itineraryId)).toBe(ITINERARY);
    expect(String(result.dayId)).toBe(DAY);
  });

  it('404 for a day that is not in the itinerary, 400 for a bad day id', async () => {
    const { access } = setup();
    await expect(access.loadDay(user, ITINERARY, '507f1f77bcf86cd799439099')).rejects.toThrow(NotFoundException);
    await expect(access.loadDay(user, ITINERARY, 'nope')).rejects.toThrow(BadRequestException);
  });

  it('loads an entry only for the owner of its itinerary', async () => {
    const entry = { get: () => ITINERARY };
    const model = { findById: vi.fn().mockResolvedValue(entry) };
    const owner = setup();
    expect(await owner.access.loadEntry(model as never, DAY, user, 'Activity')).toBe(entry);
    expect(owner.loadOwned).toHaveBeenCalledWith(ITINERARY, user);

    const stranger = setup(vi.fn().mockRejectedValue(new ForbiddenException()));
    await expect(stranger.access.loadEntry(model as never, DAY, user, 'Activity')).rejects.toThrow(ForbiddenException);
  });

  it('404 for a missing entry', async () => {
    const model = { findById: vi.fn().mockResolvedValue(null) };
    await expect(setup().access.loadEntry(model as never, DAY, user, 'Activity')).rejects.toThrow(NotFoundException);
  });
});
