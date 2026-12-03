// Added by Mohamed Hesham: FLT-29 - the airline's own flight list.
import { describe, expect, it, vi } from 'vitest';
import { FlightsService } from './flights.service.js';
import { AirlineFlightsController } from './airline-flights.controller.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';

// The auth guards pull in the User schema, which Vitest cannot build.
vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

describe('airline flight list', () => {
  const airlineId = '507f1f77bcf86cd799439015';
  const chain = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue([{ flightNumber: 'TA1' }]),
  };
  const flightModel = {
    find: vi.fn(() => chain),
    countDocuments: vi.fn().mockResolvedValue(11),
  };
  const service = new FlightsService(
    flightModel as never,
    {} as never,
    {} as never,
    {} as never,
  );

  it('returns one page of that airline only', async () => {
    const query = Object.assign(new PaginationQueryDto(), { page: 2 });

    const result = await new AirlineFlightsController(service).list(
      airlineId,
      query,
    );

    expect(flightModel.find).toHaveBeenCalledWith({ airlineId });
    expect(chain.skip).toHaveBeenCalledWith(10);
    expect(chain.limit).toHaveBeenCalledWith(10);
    expect(result).toEqual({
      data: [{ flightNumber: 'TA1' }],
      meta: { total: 11, page: 2, limit: 10, totalPages: 2 },
    });
  });
});
