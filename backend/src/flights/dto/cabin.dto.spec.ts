// Added by Mohamed Hesham: FLT-04, FLT-08, FLT-17
import { describe, expect, it } from 'vitest';
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateFlightCabinDto } from './create-flight.dto.js';

const valid = {
  cabinClass: 'economy',
  capacity: 10,
  price: 100,
  freeCheckedBags: 1,
  checkedBagWeightKg: 23,
};
const failing = async (data: object) =>
  (await validate(plainToInstance(CreateFlightCabinDto, data))).map(
    (e) => e.property,
  );

describe('CreateFlightCabinDto', () => {
  it('accepts a cabin with a baggage allowance, including zero free bags', async () => {
    expect(await failing(valid)).toEqual([]);
    expect(await failing({ ...valid, freeCheckedBags: 0 })).toEqual([]);
  });

  it('requires the allowance and weight', async () => {
    const { freeCheckedBags, checkedBagWeightKg, ...rest } = valid;
    expect(await failing(rest)).toEqual([
      'freeCheckedBags',
      'checkedBagWeightKg',
    ]);
  });

  it('rejects a price or bag weight of zero', async () => {
    expect(
      await failing({ ...valid, price: 0, checkedBagWeightKg: 0 }),
    ).toEqual(['price', 'checkedBagWeightKg']);
  });

  // Added by Mohamed Hesham: PAY-04
  it('accepts only the platform currency', async () => {
    expect(await failing({ ...valid, currency: 'USD' })).toEqual([]);
    expect(await failing({ ...valid, currency: 'EGP' })).toEqual(['currency']);
  });
});
