// Added by Mohamed Hesham: FLT-12, FLT-15
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FlightsService } from './flights.service.js';
import { SearchFlightsDto } from './dto/search-flights.dto.js';

describe('FlightsService.search passengers and sorting', () => {
  const flightModel = { find: vi.fn() };
  const airlineModel = {
    find: vi.fn(() => ({ distinct: vi.fn().mockResolvedValue([]) })),
  };
  const service = new FlightsService(
    flightModel as never,
    airlineModel as never,
    {} as never,
    { airportsExist: vi.fn().mockResolvedValue(true) } as never,
  );
  const query = (extra: object) =>
    Object.assign(new SearchFlightsDto(), {
      departureAirportId: '507f1f77bcf86cd799439011',
      arrivalAirportId: '507f1f77bcf86cd799439012',
      ...extra,
    });
  const flight = (name: string, hours: number) => ({
    name,
    departureTime: new Date('2099-01-01T00:00:00Z'),
    arrivalTime: new Date(Date.UTC(2099, 0, 1, hours)),
    cabins: [{ availableSeats: 9, price: 100, cabinClass: 'economy' }],
  });

  beforeEach(() => {
    flightModel.find.mockReset();
    flightModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([flight('long', 9), flight('short', 2)]),
    });
  });

  it('FLT-12: infants do not need a seat', async () => {
    await service.search(
      query({ adultCount: 2, childCount: 1, infantCount: 2 }),
    );

    expect(flightModel.find.mock.calls[0][0].cabins.$elemMatch).toEqual({
      availableSeats: { $gte: 3 },
    });
  });

  it('FLT-15: sorts by duration in both directions', async () => {
    const names = async (order: string) =>
      (await service.search(query({ sortBy: 'duration', order }))).data.map(
        (f) => (f as unknown as { name: string }).name,
      );

    expect(await names('asc')).toEqual(['short', 'long']);
    expect(await names('desc')).toEqual(['long', 'short']);
  });
});
