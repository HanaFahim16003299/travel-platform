// Added by Mohamed Hesham: FLT-02
import { describe, expect, it, vi } from 'vitest';
import { FlightsService } from './flights.service.js';
import { SearchFlightsDto } from './dto/search-flights.dto.js';

const admin = { id: 'admin', email: 'a@test.com', role: 'admin' } as never;
const dep = '507f1f77bcf86cd799439011';
const arr = '507f1f77bcf86cd799439012';
const airlineId = '507f1f77bcf86cd799439015';

describe('Flights accept only listed airports (FLT-02)', () => {
  const flightModel = { find: vi.fn() };
  const airlineModel = {
    find: vi.fn(),
    findById: vi.fn().mockResolvedValue({ isActive: true }),
  };
  const referenceData = { airportsExist: vi.fn().mockResolvedValue(false) };
  const service = new FlightsService(
    flightModel as never,
    airlineModel as never,
    {} as never,
    referenceData as never,
  );
  const message = 'Airports must be chosen from the airport list';

  it('rejects a search for an unknown airport', async () => {
    const query = Object.assign(new SearchFlightsDto(), {
      departureAirportId: dep,
      arrivalAirportId: arr,
    });

    await expect(service.search(query)).rejects.toThrow(message);
    expect(referenceData.airportsExist).toHaveBeenCalledWith([dep, arr]);
    expect(flightModel.find).not.toHaveBeenCalled();
  });

  it('rejects creating a flight with an unknown airport', async () => {
    await expect(
      service.create(
        {
          airlineId,
          flightNumber: 'TA1',
          departureAirportId: dep,
          arrivalAirportId: arr,
          departureTime: '2099-01-01T10:00:00Z',
          arrivalTime: '2099-01-01T12:00:00Z',
          cabins: [],
        },
        admin,
      ),
    ).rejects.toThrow(message);
  });
});
