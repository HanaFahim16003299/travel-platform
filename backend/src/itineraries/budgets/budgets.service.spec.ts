// Added by Mohamed Hesham: ITN-14
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateBudgetEntryDto, UpdateBudgetEntryDto } from './budget-entry.dto.js';

vi.mock('../shared/itinerary-store.service.js', () => ({ ItineraryStore: class {} }));
const { BudgetsService } = await import('./budgets.service.js');

const user = { id: 'u1' } as never;
const ids = { itineraryId: 'i1', dayId: 'd1' };

function setup() {
  const doc = { _id: 'b1', set: vi.fn(), save: vi.fn(), deleteOne: vi.fn() };
  const model = { create: vi.fn((data) => data) };
  const access = { loadDay: vi.fn().mockResolvedValue(ids), loadEntry: vi.fn().mockResolvedValue(doc) };
  const reference = { isSupportedCurrency: vi.fn(async (c: string) => c === 'EUR') };
  return { model, doc, service: new BudgetsService(model as never, access as never, reference as never) };
}

const errorsOf = async (cls: new () => object, body: object) =>
  (await validate(plainToInstance(cls, body))).map((e) => e.property);

describe('budget entry DTOs (ITN-14)', () => {
  it('accepts the four categories with a non-negative amount', async () => {
    for (const category of ['food', 'accommodation', 'inCityTransport', 'activities']) {
      expect(await errorsOf(CreateBudgetEntryDto, { category, amount: 0, currency: 'eur' })).toEqual([]);
    }
  });

  it('rejects a negative amount, an unknown category and a missing currency', async () => {
    expect(await errorsOf(CreateBudgetEntryDto, { category: 'souvenirs', amount: -1 })).toEqual(
      expect.arrayContaining(['category', 'amount', 'currency']),
    );
  });

  it('does not allow nulls on edit', async () => {
    expect(await errorsOf(UpdateBudgetEntryDto, { amount: null })).toContain('amount');
    expect(await errorsOf(UpdateBudgetEntryDto, {})).toEqual([]);
  });
});

describe('BudgetsService (ITN-14)', () => {
  it('adds an entry to my day', async () => {
    const { service, model } = setup();
    await service.add(user, 'i1', 'd1', { category: 'food' as never, amount: 20, currency: 'EUR' });
    expect(model.create).toHaveBeenCalledWith({ category: 'food', amount: 20, currency: 'EUR', ...ids });
  });

  it('rejects an unsupported currency on add and edit', async () => {
    const { service, model, doc } = setup();
    await expect(service.add(user, 'i1', 'd1', { category: 'food' as never, amount: 1, currency: 'XXX' })).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.update(user, 'b1', { currency: 'XXX' })).rejects.toThrow(BadRequestException);
    expect(model.create).not.toHaveBeenCalled();
    expect(doc.save).not.toHaveBeenCalled();
  });

  it('edits only the sent fields and deletes', async () => {
    const { service, doc } = setup();
    await service.update(user, 'b1', { amount: 3, currency: undefined });
    expect(doc.set).toHaveBeenCalledWith({ amount: 3 });
    expect(await service.remove(user, 'b1')).toEqual({ deleted: true, id: 'b1' });
  });
});
