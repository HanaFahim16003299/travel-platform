// Added by Mohamed Hesham: GEN-10, ACC-12
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { ReviewsService } from './reviews.service.js';
import { Role } from '../common/enums/index.js';

vi.mock('./schemas/review.schema.js', () => ({ Review: { name: 'Review' } }));
vi.mock('../hotel-bookings/schemas/hotel-booking.schema.js', () => ({
  HotelBooking: { name: 'HotelBooking' },
}));
vi.mock('../hotels/schemas/hotel.schema.js', () => ({ Hotel: { name: 'Hotel' } }));

const HOTEL = new Types.ObjectId();
const VIEWER = new Types.ObjectId().toString();

const chain = (value: unknown) => {
  const query: Record<string, unknown> = {};
  for (const step of ['select', 'populate', 'sort', 'skip', 'limit'])
    query[step] = vi.fn(() => query);
  query.lean = vi.fn().mockResolvedValue(value);
  return query;
};

describe('ReviewsService.findByHotel', () => {
  const reviewModel = { find: vi.fn(), countDocuments: vi.fn().mockResolvedValue(1) };
  const hotelModel = { findById: vi.fn() };
  const service = new ReviewsService(
    reviewModel as never,
    {} as never,
    hotelModel as never,
    {} as never,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    hotelModel.findById.mockReturnValue(
      chain({ _id: HOTEL, averageRating: 4, reviewCount: 1 }),
    );
    reviewModel.find.mockReturnValue(chain([]));
  });

  const list = (role?: Role) =>
    service.findByHotel(
      String(HOTEL),
      {} as never,
      role ? ({ id: VIEWER, role } as never) : undefined,
    );
  const filter = () => reviewModel.find.mock.calls[0][0];

  it('GEN-10 leaves hidden reviews out for guests', async () => {
    await list();
    expect(filter()).toEqual({ hotelId: HOTEL, hidden: { $ne: true } });
  });

  it('GEN-10 shows a viewer their own hidden review', async () => {
    await list(Role.User);
    expect(filter()).toEqual({
      hotelId: HOTEL,
      $or: [{ hidden: { $ne: true } }, { userId: VIEWER }],
    });
  });

  it('GEN-10 shows an admin every review', async () => {
    await list(Role.Admin);
    expect(filter()).toEqual({ hotelId: HOTEL });
  });

  it("ACC-12 shows a deactivated user's review as Deleted user", async () => {
    reviewModel.find.mockReturnValue(
      chain([
        { rating: 4, userId: { _id: 'u1', firstName: 'Ada', lastName: 'L', status: 'deactivated' } },
        { rating: 5, userId: { _id: 'u2', firstName: 'Bo', lastName: 'K', status: 'active' } },
      ]),
    );
    const { data } = await list();
    expect(data.map((review) => review.userId)).toEqual([
      { _id: null, firstName: 'Deleted', lastName: 'user' },
      { _id: 'u2', firstName: 'Bo', lastName: 'K' },
    ]);
  });
});
