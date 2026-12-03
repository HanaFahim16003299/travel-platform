// Added by Mohamed Hesham: ITN-10
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateActivityDto, UpdateActivityDto } from './activity.dto.js';

vi.mock('../shared/itinerary-store.service.js', () => ({ ItineraryStore: class {} }));
const { ActivitiesService } = await import('./activities.service.js');

const user = { id: 'u1' } as never;
const ids = { itineraryId: 'i1', dayId: 'd1' };

function setup(entry?: Record<string, unknown>) {
  const doc: Record<string, any> | undefined = entry && {
    ...entry,
    set(changes: Record<string, unknown>) {
      Object.assign(this, changes);
    },
    save: vi.fn(),
    deleteOne: vi.fn(),
  };
  const model = { create: vi.fn((data) => data) };
  const access = { loadDay: vi.fn().mockResolvedValue(ids), loadEntry: vi.fn().mockResolvedValue(doc) };
  const reference = { isSupportedCurrency: vi.fn(async (c: string) => c === 'EUR') };
  const service = new ActivitiesService(model as never, access as never, reference as never);
  return { model, access, doc, service };
}

const errorsOf = async (cls: new () => object, body: object) =>
  (await validate(plainToInstance(cls, body))).map((e) => e.property);

describe('activity DTOs (ITN-10)', () => {
  it('needs a name and a description; time and cost are optional', async () => {
    expect(await errorsOf(CreateActivityDto, { name: 'Museum', description: 'Old art' })).toEqual([]);
    expect(await errorsOf(CreateActivityDto, {})).toEqual(expect.arrayContaining(['name', 'description']));
  });

  it('rejects a negative cost and a bad time', async () => {
    const body = { name: 'a', description: 'b', time: '25:00', cost: -1 };
    expect(await errorsOf(CreateActivityDto, body)).toEqual(expect.arrayContaining(['time', 'cost']));
  });

  it('on edit: name cannot be nulled, time and cost can be cleared', async () => {
    expect(await errorsOf(UpdateActivityDto, { name: null })).toContain('name');
    expect(await errorsOf(UpdateActivityDto, { time: null, cost: null })).toEqual([]);
  });
});

describe('ActivitiesService (ITN-10)', () => {
  it('adds an activity to my day', async () => {
    const { service, model } = setup();
    await service.add(user, 'i1', 'd1', { name: 'Museum', description: 'Art', cost: 12, currency: 'EUR' });
    expect(model.create).toHaveBeenCalledWith(expect.objectContaining({ ...ids, name: 'Museum', cost: 12, currency: 'EUR' }));
  });

  it('a cost needs a supported currency', async () => {
    const { service, model } = setup();
    const base = { name: 'a', description: 'b', cost: 5 };
    await expect(service.add(user, 'i1', 'd1', base)).rejects.toThrow(BadRequestException);
    await expect(service.add(user, 'i1', 'd1', { ...base, currency: 'XXX' })).rejects.toThrow(BadRequestException);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('keeps the stored currency when only the cost changes, and clears it with the cost', async () => {
    const { service, doc } = setup({ cost: 5, currency: 'EUR' });
    await service.update(user, 'a1', { cost: 9 });
    expect(doc).toMatchObject({ cost: 9, currency: 'EUR' });
    await service.update(user, 'a1', { cost: null as never });
    expect(doc?.cost).toBeUndefined();
    expect(doc?.currency).toBeUndefined();
  });

  // Added by Mohamed Hesham: ITN-10
  it('rejects a currency sent for an activity that has no cost', async () => {
    const { service, doc } = setup({ name: 'Walk', description: 'Free' });
    await expect(service.update(user, 'a1', { currency: 'EUR' })).rejects.toThrow('cost is required');
    expect(doc?.save).not.toHaveBeenCalled();
  });

  it('changes the currency of an activity that has a cost', async () => {
    const { service, doc } = setup({ cost: 5, currency: 'USD' });
    await service.update(user, 'a1', { currency: 'EUR' });
    expect(doc).toMatchObject({ cost: 5, currency: 'EUR' });
  });

  it('leaves fields that were not sent (a DTO instance carries them as undefined)', async () => {
    const { service, doc } = setup({ name: 'Museum', description: 'Art', cost: 5, currency: 'EUR' });
    await service.update(user, 'a1', { time: '10:00', name: undefined, description: undefined });
    expect(doc).toMatchObject({ name: 'Museum', description: 'Art', time: '10:00', cost: 5 });
  });

  it('deletes my activity', async () => {
    const { service, doc } = setup({ _id: 'a1', images: [] });
    expect(await service.remove(user, 'a1')).toEqual({ deleted: true, id: 'a1' });
    expect(doc?.deleteOne).toHaveBeenCalled();
  });
});
