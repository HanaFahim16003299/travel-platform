// Added by Mohamed Hesham: HTL-16 (extended below by later requirement ids).
import { describe, it, expect, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { HotelBookingsService } from './hotel-bookings.service.js';
import type { CreateHotelBookingDto } from './dto/create-hotel-booking.dto.js';

const USER_ID = 'a'.repeat(24);
const HOTEL_ID = 'b'.repeat(24);
const ROOM_A = 'c'.repeat(24);
const ROOM_B = 'd'.repeat(24);
const BOOKING_ID = 'e'.repeat(24);

const room = (id: string, pricePerNight: number) => ({
  _id: id,
  name: `Room ${id[0]}`,
  pricePerNight,
  maxAdults: 2,
  maxChildren: 1,
});

const inSession = (value: unknown) => ({
  session: vi.fn().mockResolvedValue(value),
});

function setup(rooms = [room(ROOM_A, 100.1)], nights = 2) {
  const saved: Record<string, unknown>[] = [];
  const bookingModel = vi.fn().mockImplementation(function (
    this: Record<string, unknown>,
    data: object,
  ) {
    Object.assign(this, data);
    this._id = 'e'.repeat(24);
    this.save = vi.fn().mockResolvedValue(this);
    saved.push(this);
  });
  const hotelModel = {
    findOne: vi.fn().mockReturnValue(inSession({ policies: {} })),
  };
  const roomModel = { find: vi.fn().mockReturnValue(inSession(rooms)) };
  const availabilityModel = {
    updateMany: vi
      .fn()
      .mockResolvedValue({ modifiedCount: rooms.length * nights }),
  };
  const connection = {
    startSession: vi.fn().mockResolvedValue({
      withTransaction: (fn: () => unknown) => fn(),
      endSession: vi.fn(),
    }),
  };
  const payments = { cancelPendingPaymentForBooking: vi.fn() };
  const notifier = { confirmed: vi.fn(), cancelled: vi.fn() };
  const service = new HotelBookingsService(
    bookingModel as never,
    hotelModel as never,
    roomModel as never,
    availabilityModel as never,
    connection as never,
    notifier as never,
    payments as never,
  );
  return { service, saved, bookingModel, availabilityModel, payments, notifier };
}

const dto = (rooms: object[]) =>
  ({
    hotelId: HOTEL_ID,
    checkIn: '2099-01-10',
    checkOut: '2099-01-12',
    rooms,
  }) as CreateHotelBookingDto;

const sel = (roomId: string, adults: number, childrenAges: number[] = []) => ({
  roomId,
  adults,
  childrenAges,
});

describe('HotelBookingsService.create (HTL-16)', () => {
  it('stores guests per room and totals nights x price of every room', async () => {
    const { service, saved } = setup([
      room(ROOM_A, 100.1),
      room(ROOM_B, 50.2),
    ]);
    await service.create(
      USER_ID,
      dto([sel(ROOM_A, 2, [5]), sel(ROOM_B, 0, [17])]),
    );
    expect(saved[0].guests).toBe(4);
    expect(saved[0].totalPrice).toBe(300.6);
    expect(saved[0].rooms).toEqual([
      expect.objectContaining({
        roomId: ROOM_A,
        pricePerNight: 100.1,
        adults: 2,
        childrenAges: [5],
      }),
      expect.objectContaining({
        roomId: ROOM_B,
        adults: 0,
        childrenAges: [17],
      }),
    ]);
  });

  it('rejects a reservation without any adult', async () => {
    const { service } = setup();
    await expect(
      service.create(USER_ID, dto([sel(ROOM_A, 0, [9])])),
    ).rejects.toThrow('At least one adult');
  });

  it('rejects a room above its maximum occupancy, even if another has space', async () => {
    const { service, saved } = setup([room(ROOM_A, 100), room(ROOM_B, 50)]);
    await expect(
      service.create(USER_ID, dto([sel(ROOM_A, 2, [1, 2]), sel(ROOM_B, 1)])),
    ).rejects.toThrow('maximum occupancy');
    expect(saved).toHaveLength(0);
  });

  it('rejects the same room twice', async () => {
    const { service } = setup();
    await expect(
      service.create(USER_ID, dto([sel(ROOM_A, 1), sel(ROOM_A, 1)])),
    ).rejects.toThrow(BadRequestException);
  });
});

// Added by Mohamed Hesham: HTL-18.
describe('HotelBookingsService holds (HTL-18)', () => {
  it('holds the rooms for exactly 10 minutes', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T12:00:00.000Z'));
    const { service, saved } = setup();
    await service.create(USER_ID, dto([sel(ROOM_A, 1)]));
    expect(saved[0].expiresAt).toEqual(new Date('2026-12-03T12:10:00.000Z'));
    vi.useRealTimers();
  });

  it('expires every stale hold, continuing after one failure', async () => {
    const { service, bookingModel } = setup();
    const lean = vi.fn().mockResolvedValue([{ _id: 'one' }, { _id: 'two' }]);
    const select = vi.fn().mockReturnValue({ lean });
    const find = vi.fn().mockReturnValue({ select });
    Object.assign(bookingModel, { find });
    const expire = vi
      .spyOn(service, 'expireBooking')
      .mockRejectedValueOnce(new Error('db down'))
      .mockResolvedValue({} as never);

    await service.expireStaleHolds();

    expect(find).toHaveBeenCalledWith({
      status: 'Pending Payment',
      expiresAt: { $lte: expect.any(Date) },
    });
    expect(expire.mock.calls).toEqual([['one'], ['two']]);
  });

  it('releases the rooms and cancels the pending PaymentIntent', async () => {
    const booking = {
      _id: BOOKING_ID,
      status: 'Pending Payment',
      expiresAt: new Date(Date.now() - 1000),
      save: vi.fn(),
    };
    const { service, bookingModel, availabilityModel, payments } = setup();
    Object.assign(bookingModel, {
      findById: vi.fn().mockReturnValue(inSession(booking)),
    });

    await service.expireBooking(BOOKING_ID);

    expect(booking.status).toBe('Expired');
    expect(availabilityModel.updateMany).toHaveBeenCalledWith(
      { bookingId: BOOKING_ID },
      { $set: { bookingId: null } },
      expect.anything(),
    );
    expect(payments.cancelPendingPaymentForBooking).toHaveBeenCalledWith(
      'hotel',
      BOOKING_ID,
    );
  });
});

// Added by Mohamed Hesham: HTL-23, GEN-11.
describe('HotelBookingsService.completePastStays (GEN-11)', () => {
  it('moves only Confirmed stays whose check-out date has passed', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T15:00:00.000Z'));
    const { service, bookingModel } = setup();
    const updateMany = vi.fn().mockResolvedValue({ modifiedCount: 0 });
    Object.assign(bookingModel, { updateMany });

    await service.completePastStays();

    expect(updateMany).toHaveBeenCalledWith(
      {
        status: 'Confirmed',
        checkOut: { $lt: new Date('2026-12-03T00:00:00.000Z') },
      },
      { $set: { status: 'Completed' } },
    );
    vi.useRealTimers();
  });
});

// Added by Mohamed Hesham: HTL-20.
describe('HotelBookingsService.findAll groups (HTL-20)', () => {
  async function list(query: object) {
    const { service, bookingModel } = setup();
    const chain = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    const find = vi.fn().mockReturnValue(chain);
    const countDocuments = vi.fn().mockResolvedValue(0);
    Object.assign(bookingModel, { find, countDocuments });
    await service.findAll(USER_ID, {
      page: 1,
      limit: 10,
      order: 'asc',
      ...query,
    });
    return { find, countDocuments, chain };
  }

  it.each([
    ['upcoming', ['Pending Payment', 'Confirmed']],
    ['past', ['Completed']],
    ['cancelled', ['Cancelled', 'Expired']],
  ])('filters the %s group', async (group, statuses) => {
    const { find, countDocuments } = await list({ group });
    const filter = { userId: USER_ID, status: { $in: statuses } };
    expect(find).toHaveBeenCalledWith(filter);
    expect(countDocuments).toHaveBeenCalledWith(filter);
  });

  it('returns every reservation without a group, newest first', async () => {
    const { find, chain } = await list({});
    expect(find).toHaveBeenCalledWith({ userId: USER_ID });
    expect(chain.sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
  });

  it('lists upcoming stays by nearest check-in', async () => {
    const { chain } = await list({ group: 'upcoming' });
    expect(chain.sort).toHaveBeenCalledWith({ checkIn: 1, _id: 1 });
  });
});

// Added by Mohamed Hesham: HTL-21.
const stay = (overrides: object = {}) => ({
  _id: BOOKING_ID,
  userId: USER_ID,
  hotelId: HOTEL_ID,
  bookingReference: 'ABC234',
  status: 'Confirmed',
  checkIn: new Date('2099-01-10T00:00:00.000Z'),
  checkOut: new Date('2099-01-12T00:00:00.000Z'),
  totalPrice: 200.5,
  currency: 'USD',
  refundAmount: 0,
  refundPercent: 0,
  refundStatus: 'Not Required',
  policies: {
    cancellationTiers: [{ daysBeforeCheckIn: 2, refundPercent: 50 }],
  },
  save: vi.fn(),
  ...overrides,
});

function setupStay(booking: object) {
  const context = setup();
  const findOne = vi.fn().mockReturnValue(
    Object.assign(Promise.resolve(booking), inSession(booking)),
  );
  Object.assign(context.bookingModel, { findOne });
  return { ...context, findOne };
}

describe('HotelBookingsService cancellation (HTL-21)', () => {
  it('quotes the refund for the owner without changing anything', async () => {
    const booking = stay();
    const { service, findOne } = setupStay(booking);

    await expect(
      service.cancellationQuote(USER_ID, BOOKING_ID),
    ).resolves.toEqual({
      bookingId: BOOKING_ID,
      totalPrice: 200.5,
      currency: 'USD',
      refundPercent: 50,
      refundAmount: 100.25,
    });
    expect(findOne).toHaveBeenCalledWith({ _id: BOOKING_ID, userId: USER_ID });
    expect(booking.save).not.toHaveBeenCalled();
  });

  it.each(['Pending Payment', 'Expired', 'Completed', 'Cancelled'])(
    'gives no quote for a %s reservation',
    async (status) => {
      const { service } = setupStay(stay({ status }));
      await expect(
        service.cancellationQuote(USER_ID, BOOKING_ID),
      ).rejects.toThrow('Only confirmed');
    },
  );

  it.each(['Pending Payment', 'Expired', 'Completed'])(
    'refuses to cancel a %s reservation',
    async (status) => {
      const booking = stay({ status });
      const { service } = setupStay(booking);
      await expect(service.cancel(USER_ID, BOOKING_ID)).rejects.toThrow(
        'Only confirmed',
      );
      expect(booking.save).not.toHaveBeenCalled();
    },
  );

  it('refuses from the check-in date on', async () => {
    const { service } = setupStay(
      stay({ checkIn: new Date('2020-01-01T00:00:00.000Z') }),
    );
    await expect(
      service.cancellationQuote(USER_ID, BOOKING_ID),
    ).rejects.toThrow('after check-in');
  });

  it('cancels with the quoted refund and releases the rooms', async () => {
    const booking = stay();
    const { service, availabilityModel } = setupStay(booking);
    const result = await service.cancel(USER_ID, BOOKING_ID);
    expect(booking.status).toBe('Cancelled');
    expect(result.refund).toMatchObject({ amount: 100.25, percent: 50 });
    expect(availabilityModel.updateMany).toHaveBeenCalled();
  });
});

// Added by Mohamed Hesham: HTL-17, GEN-01.
describe('HotelBookingsService notifications (HTL-17, GEN-01)', () => {
  function setupConfirm(status: string) {
    const booking = stay({
      status,
      bookingReference: undefined,
      expiresAt: new Date(Date.now() + 60_000),
      policyAcceptedAt: new Date(),
      rooms: [{ roomId: ROOM_A }],
    });
    booking.save = vi.fn().mockResolvedValue(booking);
    const context = setup();
    Object.assign(context.bookingModel, {
      findById: vi.fn().mockReturnValue(inSession(booking)),
      exists: vi.fn().mockReturnValue(inSession(null)),
    });
    Object.assign(context.availabilityModel, {
      countDocuments: vi.fn().mockReturnValue(inSession(2)),
    });
    return { ...context, booking };
  }

  it('notifies once the reservation is confirmed', async () => {
    const { service, notifier, booking } = setupConfirm('Pending Payment');
    await service.confirmBooking(BOOKING_ID);
    expect(notifier.confirmed).toHaveBeenCalledWith(booking);
  });

  it('does not notify again for an already confirmed reservation', async () => {
    const { service, notifier } = setupConfirm('Confirmed');
    await service.confirmBooking(BOOKING_ID);
    expect(notifier.confirmed).not.toHaveBeenCalled();
  });

  it('notifies a cancellation even when the refund is 0', async () => {
    const booking = stay({ policies: { cancellationTiers: [] } });
    const { service, notifier } = setupStay(booking);
    await service.cancel(USER_ID, BOOKING_ID);
    expect(notifier.cancelled).toHaveBeenCalledWith(booking);
  });
});
