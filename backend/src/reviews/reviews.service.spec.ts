// Added by Mohamed Hesham: HTL-23.
import { describe, it, expect, vi } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { BookingStatus } from '../hotel-bookings/enums/booking-status.enum.js';

const USER_ID = 'a'.repeat(24);
const BOOKING_ID = 'b'.repeat(24);

function setup(status: string) {
  const inSession = (value: unknown) => ({
    session: vi.fn().mockResolvedValue(value),
  });
  const reviewModel = vi.fn().mockImplementation(function (
    this: Record<string, unknown>,
    data: object,
  ) {
    Object.assign(this, data);
    this.save = vi.fn();
  });
  Object.assign(reviewModel, {
    findOne: vi.fn().mockReturnValue(inSession(null)),
    aggregate: vi.fn().mockReturnValue(inSession([])),
  });
  const bookingModel = {
    findById: vi.fn().mockReturnValue(
      inSession({
        _id: BOOKING_ID,
        userId: USER_ID,
        hotelId: 'c'.repeat(24),
        status,
        checkOut: new Date('2020-01-01'),
      }),
    ),
  };
  const hotelModel = {
    findById: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(inSession({ _id: 'h' })),
    }),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }),
  };
  const connection = {
    startSession: vi.fn().mockResolvedValue({
      withTransaction: (fn: () => unknown) => fn(),
      endSession: vi.fn(),
    }),
  };
  return new ReviewsService(
    reviewModel as never,
    bookingModel as never,
    hotelModel as never,
    connection as never,
  );
}

const errorsFor = (body: object) =>
  validate(plainToInstance(CreateReviewDto, body));

describe('Reviews (HTL-23)', () => {
  it('accepts a rating-only review of a Completed reservation', async () => {
    const service = setup(BookingStatus.Completed);
    await expect(
      service.create(USER_ID, BOOKING_ID, { rating: 4 }),
    ).resolves.toMatchObject({ rating: 4 });
  });

  it('rejects a Confirmed reservation, even after check-out', async () => {
    const service = setup(BookingStatus.Confirmed);
    await expect(
      service.create(USER_ID, BOOKING_ID, { rating: 4 }),
    ).rejects.toThrow('Only completed reservations');
  });

  it('makes the comment optional but at most 1000 characters', async () => {
    expect(await errorsFor({ rating: 5 })).toHaveLength(0);
    expect(await errorsFor({ rating: 5, comment: '' })).toHaveLength(0);
    expect(
      await errorsFor({ rating: 5, comment: 'x'.repeat(1001) }),
    ).toHaveLength(1);
  });
});
