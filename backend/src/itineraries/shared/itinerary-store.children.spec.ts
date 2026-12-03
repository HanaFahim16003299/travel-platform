// Added by Mohamed Hesham: ITN-21 - public view and clone include activities and budgets.
import { describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { deleteStoredImage } from '../../uploads/stored-image.js';

vi.mock('../../uploads/stored-image.js', () => ({ deleteStoredImage: vi.fn() }));
// the schema does not load under Vitest (enum prop without a type)
vi.mock('../schemas/itinerary.schema.js', () => ({ Itinerary: class Itinerary {} }));
const { ItineraryStore } = await import('./itinerary-store.service.js');

const child = (docs: object[]) => ({
  find: vi.fn(() => ({ lean: vi.fn().mockResolvedValue(docs) })),
  insertMany: vi.fn(),
});

const oldDay = new Types.ObjectId();
const newDay = new Types.ObjectId();
const copyId = new Types.ObjectId();

function setup() {
  const models = {
    Activity: child([{ _id: 'a', itineraryId: 'src', dayId: oldDay, name: 'Museum', cost: 5, currency: 'EUR' }]),
    BudgetEntry: child([
      { _id: 'b', itineraryId: 'src', dayId: oldDay, amount: 10 },
      { _id: 'orphan', itineraryId: 'src', dayId: new Types.ObjectId(), amount: 99 },
    ]),
    TransportCost: child([{ _id: 't', itineraryId: 'src', dayId: oldDay, mode: 'Train' }]),
  };
  return { models, store: new ItineraryStore({} as never, { models } as never) };
}

describe('ItineraryStore children (ITN-21)', () => {
  it('returns activities, budget entries and transport costs for a view', async () => {
    const result = await setup().store.loadChildren('src');
    expect(Object.keys(result)).toEqual(['activities', 'budgetEntries', 'transportCosts']);
    expect(result.activities).toHaveLength(1);
  });

  it('copies them to the clone, pointing at the new itinerary and day', async () => {
    const { store, models } = setup();
    await store.copyChildren('src', copyId, new Map([[String(oldDay), newDay]]));

    expect(models.Activity.insertMany).toHaveBeenCalledWith([
      { itineraryId: copyId, dayId: newDay, name: 'Museum', cost: 5, currency: 'EUR' },
    ]);
    // an entry left over from a removed day is not copied (it would fail the whole clone)
    expect(models.BudgetEntry.insertMany).toHaveBeenCalledWith([{ itineraryId: copyId, dayId: newDay, amount: 10 }]);
    expect(models.TransportCost.insertMany).toHaveBeenCalledWith([{ itineraryId: copyId, dayId: newDay, mode: 'Train' }]);
  });
});

// Changed by Mohamed Hesham: ITN-12
describe('ItineraryStore.deleteChildren (ITN-12)', () => {
  it('removes the image files of deleted activities that nothing else shows', async () => {
    const Activity = {
      distinct: vi.fn().mockResolvedValue(['/uploads/gone.jpg', '/uploads/shared.jpg']),
      deleteMany: vi.fn(),
      exists: vi.fn(async ({ images }) => images === '/uploads/shared.jpg'),
    };
    vi.mocked(deleteStoredImage).mockClear();
    await new ItineraryStore({} as never, { models: { Activity } } as never).deleteChildren({ dayId: oldDay });

    expect(Activity.deleteMany).toHaveBeenCalledWith({ dayId: oldDay });
    expect(deleteStoredImage).toHaveBeenCalledTimes(1);
    expect(deleteStoredImage).toHaveBeenCalledWith('gone.jpg');
  });
});
