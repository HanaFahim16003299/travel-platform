import { describe, expect, it, vi } from 'vitest';
import { ReferenceDataService } from './reference-data.service.js';

const CAIRO = '507f1f77bcf86cd799439011';
const DUBAI = '507f1f77bcf86cd799439012';

/** A Mongoose model whose find().select().lean() resolves with `rows`. */
function model(rows: object[]) {
  const lean = vi.fn().mockResolvedValue(rows);
  const select = vi.fn().mockReturnValue({ lean });
  const find = vi.fn().mockReturnValue({ select });
  return { find, select, lean };
}

function service(cities = model([]), countries = model([])) {
  return {
    cities,
    countries,
    service: new ReferenceDataService(
      countries as never,
      cities as never,
      {} as never,
      {} as never,
    ),
  };
}

describe('ITN-28 ReferenceDataService.cityNames / countryNames', () => {
  it('returns a map from id to name, asking only for the name', async () => {
    const { service: s, cities } = service(
      model([
        { _id: CAIRO, name: 'Cairo' },
        { _id: DUBAI, name: 'Dubai' },
      ]),
    );
    const names = await s.cityNames([CAIRO, DUBAI]);
    expect(names.get(CAIRO)).toBe('Cairo');
    expect(names.get(DUBAI)).toBe('Dubai');
    expect(cities.select).toHaveBeenCalledWith('name');
  });

  it('asks the database once, with each id only once', async () => {
    const { service: s, cities } = service(
      model([{ _id: CAIRO, name: 'Cairo' }]),
    );
    await s.cityNames([CAIRO, CAIRO, { toString: () => CAIRO }]);
    expect(cities.find).toHaveBeenCalledTimes(1);
    expect(cities.find).toHaveBeenCalledWith({ _id: { $in: [CAIRO] } });
  });

  it('skips invalid ids and does not query when nothing valid is left', async () => {
    const { service: s, cities, countries } = service();
    expect((await s.cityNames(['nope', undefined, null])).size).toBe(0);
    expect((await s.countryNames([])).size).toBe(0);
    expect(cities.find).not.toHaveBeenCalled();
    expect(countries.find).not.toHaveBeenCalled();
  });

  it('leaves out ids that are not in the dataset', async () => {
    const { service: s } = service(model([{ _id: CAIRO, name: 'Cairo' }]));
    const names = await s.cityNames([CAIRO, DUBAI]);
    expect(names.has(DUBAI)).toBe(false);
  });

  it('reads country names from the countries model', async () => {
    const {
      service: s,
      countries,
      cities,
    } = service(model([]), model([{ _id: CAIRO, name: 'Egypt' }]));
    expect((await s.countryNames([CAIRO])).get(CAIRO)).toBe('Egypt');
    expect(countries.find).toHaveBeenCalledTimes(1);
    expect(cities.find).not.toHaveBeenCalled();
  });
});
