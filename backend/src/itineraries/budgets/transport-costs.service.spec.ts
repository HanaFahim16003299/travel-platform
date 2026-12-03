// Added by Mohamed Hesham: ITN-16
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateTransportCostDto, UpdateTransportCostDto } from './transport-cost.dto.js';

vi.mock('../shared/itinerary-store.service.js', () => ({ ItineraryStore: class {} }));
const { TransportCostsService } = await import('./transport-costs.service.js');

const user = { id: 'u1' } as never;
const FROM = '507f1f77bcf86cd799439021';
const TO = '507f1f77bcf86cd799439022';
const DAY = '507f1f77bcf86cd799439012';
const body = { mode: 'Train', fromCityId: FROM, toCityId: TO, amount: 40, currency: 'EUR', dayId: DAY };

function setup(knownCities = [FROM, TO]) {
  const doc = { _id: 't1', itineraryId: 'i1', get: () => 'i1', set: vi.fn(), save: vi.fn(), deleteOne: vi.fn() };
  const model = { create: vi.fn((data) => data) };
  const access = {
    loadDay: vi.fn().mockResolvedValue({ itineraryId: 'i1', dayId: DAY }),
    loadEntry: vi.fn().mockResolvedValue(doc),
  };
  const reference = {
    isSupportedCurrency: vi.fn(async (c: string) => c === 'EUR'),
    cityExists: vi.fn(async (id: string) => knownCities.includes(id)),
  };
  const service = new TransportCostsService(model as never, access as never, reference as never);
  return { model, access, doc, service };
}

const errorsOf = async (cls: new () => object, value: object) =>
  (await validate(plainToInstance(cls, value))).map((e) => e.property);

describe('transport cost DTOs (ITN-16)', () => {
  it('requires mode, from, to, amount, currency and day', async () => {
    expect(await errorsOf(CreateTransportCostDto, body)).toEqual([]);
    expect(await errorsOf(CreateTransportCostDto, {})).toEqual(
      expect.arrayContaining(['mode', 'fromCityId', 'toCityId', 'amount', 'currency', 'dayId']),
    );
  });

  it('rejects a negative amount and nulls on edit', async () => {
    expect(await errorsOf(CreateTransportCostDto, { ...body, amount: -5 })).toContain('amount');
    expect(await errorsOf(UpdateTransportCostDto, { dayId: null })).toContain('dayId');
  });
});

describe('TransportCostsService (ITN-16)', () => {
  it('adds a transport cost to a day of my itinerary', async () => {
    const { service, model, access } = setup();
    await service.add(user, 'i1', body);
    expect(access.loadDay).toHaveBeenCalledWith(user, 'i1', DAY);
    expect(model.create).toHaveBeenCalledWith(expect.objectContaining({ ...body, itineraryId: 'i1' }));
  });

  it('rejects an unknown city or currency', async () => {
    await expect(setup([FROM]).service.add(user, 'i1', body)).rejects.toThrow(BadRequestException);
    await expect(setup().service.add(user, 'i1', { ...body, currency: 'XXX' })).rejects.toThrow(BadRequestException);
  });

  it('checks a new day belongs to the same itinerary on edit, then deletes', async () => {
    const { service, access, doc } = setup();
    await service.update(user, 't1', { dayId: DAY });
    expect(access.loadDay).toHaveBeenCalledWith(user, 'i1', DAY);
    expect(doc.set).toHaveBeenCalledWith({ dayId: DAY });
    expect(await service.remove(user, 't1')).toEqual({ deleted: true, id: 't1' });
  });
});
