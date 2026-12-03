// ACC-12: account deactivation is refused while upcoming flight bookings exist.
// Added by Joumana Hozayen (review B1).
// ACC-09: profile updates save only when every field is valid.
// Changed by Mohamed Hesham: ACC-09
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { UsersController } from './users.controller.js';
import { AccountStatus } from '../common/enums/index.js';

// The real schemas need decorator metadata that Vitest does not emit; the controller
// only needs the model and the bookings service, which the test passes in directly.
vi.mock('./schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));
vi.mock('../flight-bookings/flight-bookings.service.js', () => ({
  FlightBookingsService: class {},
}));
// Changed by Mohamed Hesham: ACC-12
vi.mock('../hotel-bookings/hotel-bookings.service.js', () => ({
  HotelBookingsService: class {},
}));

describe('UsersController.deactivate (ACC-12)', () => {
  const me = { id: 'u1', email: 'u@test.com', role: 'user' } as never;
  const res = { clearCookie: vi.fn() };
  let user: Record<string, unknown> & { save: ReturnType<typeof vi.fn> };
  let flightBookings: {
    hasUpcomingConfirmedBookings: ReturnType<typeof vi.fn>;
    hasActiveHold: ReturnType<typeof vi.fn>;
  };
  // Changed by Mohamed Hesham: ACC-12
  let hotelBookings: {
    hasUpcomingConfirmedBookings: ReturnType<typeof vi.fn>;
    hasActiveHold: ReturnType<typeof vi.fn>;
  };
  let controller: UsersController;

  beforeEach(() => {
    hotelBookings = { hasUpcomingConfirmedBookings: vi.fn(), hasActiveHold: vi.fn() };
    user = {
      passwordHash: bcrypt.hashSync('Secret123', 4),
      status: AccountStatus.Active,
      tokenVersion: 0,
      save: vi.fn().mockResolvedValue(undefined),
    };
    const users = {
      findById: vi
        .fn()
        .mockReturnValue({ select: vi.fn().mockResolvedValue(user) }),
    };
    flightBookings = { hasUpcomingConfirmedBookings: vi.fn(), hasActiveHold: vi.fn() };
    // Changed by Mohamed Hesham: ACC-09 - controller now also takes ReferenceDataService.
    controller = new UsersController(
      users as never,
      flightBookings as never,
      {} as never,
      hotelBookings as never,
    );
  });

  it('refuses with 409 while the user has upcoming confirmed flight bookings', async () => {
    flightBookings.hasUpcomingConfirmedBookings.mockResolvedValue(true);

    await expect(
      controller.deactivate(me, { password: 'Secret123' }, res as never),
    ).rejects.toThrow(ConflictException);
    expect(user.save).not.toHaveBeenCalled();
  });

  // Added by Mohamed Hesham: ACC-12
  it('refuses with 409 while the user has an upcoming confirmed hotel stay', async () => {
    flightBookings.hasUpcomingConfirmedBookings.mockResolvedValue(false);
    hotelBookings.hasUpcomingConfirmedBookings.mockResolvedValue(true);

    await expect(
      controller.deactivate(me, { password: 'Secret123' }, res as never),
    ).rejects.toThrow(ConflictException);
    expect(user.save).not.toHaveBeenCalled();
  });

  // Added by Mohamed Hesham: ACC-12 - a hold being paid could still become Confirmed.
  it.each(['flight', 'hotel'])('refuses while a %s booking is held for payment', async (kind) => {
    (kind === 'flight' ? flightBookings : hotelBookings).hasActiveHold.mockResolvedValue(true);

    await expect(
      controller.deactivate(me, { password: 'Secret123' }, res as never),
    ).rejects.toThrow(ConflictException);
    expect(user.save).not.toHaveBeenCalled();
  });

  it('deactivates the account when there are no upcoming bookings', async () => {
    flightBookings.hasUpcomingConfirmedBookings.mockResolvedValue(false);

    await controller.deactivate(me, { password: 'Secret123' }, res as never);

    expect(user.status).toBe(AccountStatus.Deactivated);
    expect(user.save).toHaveBeenCalled();
  });
});

// Changed by Mohamed Hesham: ACC-09
describe('UsersController.update (ACC-09)', () => {
  const me = { id: 'u1', email: 'u@test.com', role: 'user' } as never;
  let users: { findByIdAndUpdate: ReturnType<typeof vi.fn> };
  let referenceData: { isSupportedCurrency: ReturnType<typeof vi.fn> };
  let controller: UsersController;

  beforeEach(() => {
    users = {
      findByIdAndUpdate: vi.fn().mockReturnValue({
        select: vi
          .fn()
          .mockReturnValue({ lean: vi.fn().mockResolvedValue({ id: 'u1' }) }),
      }),
    };
    referenceData = { isSupportedCurrency: vi.fn().mockResolvedValue(true) };
    controller = new UsersController(
      users as never,
      {} as never,
      referenceData as never,
      {} as never,
    );
  });

  it('saves the update when the currency is supported', async () => {
    await controller.update(me, {
      preferences: { currency: 'usd' },
    } as never);

    expect(referenceData.isSupportedCurrency).toHaveBeenCalledWith('USD');
    expect(users.findByIdAndUpdate).toHaveBeenCalledWith(
      'u1',
      { $set: { 'preferences.currency': 'USD' } },
      { new: true },
    );
  });

  it('rejects an unsupported currency with 400 and does not save', async () => {
    referenceData.isSupportedCurrency.mockResolvedValue(false);

    await expect(
      controller.update(me, { preferences: { currency: 'ZZZ' } } as never),
    ).rejects.toThrow(BadRequestException);
    expect(users.findByIdAndUpdate).not.toHaveBeenCalled();
  });
});
