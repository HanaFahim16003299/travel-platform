// ITN-01: an itinerary needs at least one country, on both create and update.
// Changed by Mohamed Hesham: ITN-01
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateItineraryDto, UpdateItineraryDto } from './itinerary.dto.js';

const errorsOf = async (cls: new () => object, body: object) =>
  (await validate(plainToInstance(cls, body))).map((e) => e.property);

const validCreateBody = {
  title: 'Two weeks in Germany',
  countryIds: ['507f1f77bcf86cd799439011'],
  startDate: '2026-12-20',
};

describe('CreateItineraryDto (ITN-01)', () => {
  it('accepts at least one country', async () => {
    expect(await errorsOf(CreateItineraryDto, validCreateBody)).toEqual([]);
  });

  it('rejects an empty countryIds', async () => {
    expect(
      await errorsOf(CreateItineraryDto, { ...validCreateBody, countryIds: [] }),
    ).toContain('countryIds');
  });
});

describe('UpdateItineraryDto (ITN-01)', () => {
  it('allows omitting countryIds entirely', async () => {
    expect(await errorsOf(UpdateItineraryDto, { title: 'Renamed' })).toEqual([]);
  });

  it('rejects an empty countryIds', async () => {
    expect(await errorsOf(UpdateItineraryDto, { countryIds: [] })).toContain('countryIds');
  });
});
