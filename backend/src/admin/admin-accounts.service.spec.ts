// ACC-14: account search matches email, first/last name, and a full name
// such as "John Smith" (same approach as blog.service.ts for authors).
// ACC-07a, ACC-13: creating a moderator sets mustChangePassword and rejects
// a providerId that does not exist.
// Changed by Mohamed Hesham: ACC-14-ACC-07a-ACC-13
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { AdminAccountsService } from './admin-accounts.service.js';
import { ProviderType } from '../common/enums/index.js';

// Vitest does not emit the decorator metadata the real schema needs; these
// tests only need the model, supplied directly below. Same workaround as
// users.controller.spec.ts.
vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

describe('AdminAccountsService.list search (ACC-14)', () => {
  it('matches email, first/last name, and a full name like "John Smith"', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    const users = {
      find: vi.fn().mockReturnValue(query),
      countDocuments: vi.fn().mockResolvedValue(0),
    };
    const service = new AdminAccountsService(
      users as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await service.list({ search: 'John Smith', page: 1, limit: 10 } as never);

    const filter = users.find.mock.calls[0][0];
    expect(filter.$or).toEqual(
      expect.arrayContaining([
        { email: expect.any(RegExp) },
        { firstName: expect.any(RegExp) },
        { lastName: expect.any(RegExp) },
      ]),
    );
    expect(filter.$or).toEqual(
      expect.arrayContaining([expect.objectContaining({ $expr: expect.anything() })]),
    );
  });

  // Added by Mohamed Hesham: GEN-05
  it('answers with data and meta', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{ email: 'a@test.com' }]),
    };
    const users = {
      find: vi.fn().mockReturnValue(query),
      countDocuments: vi.fn().mockResolvedValue(1),
    };
    const service = new AdminAccountsService(
      users as never, {} as never, {} as never, {} as never, {} as never,
    );

    const result = await service.list({ page: 1, limit: 10 } as never);

    expect(result).toEqual({
      data: [{ email: 'a@test.com' }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
  });

  it('still searches by email alone', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    const users = {
      find: vi.fn().mockReturnValue(query),
      countDocuments: vi.fn().mockResolvedValue(0),
    };
    const service = new AdminAccountsService(
      users as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await service.list({ search: 'ada@test.com', page: 1, limit: 10 } as never);

    const filter = users.find.mock.calls[0][0];
    const emailEntry = filter.$or.find((e: Record<string, unknown>) => 'email' in e);
    expect((emailEntry.email as RegExp).test('ada@test.com')).toBe(true);
  });
});

describe('AdminAccountsService.createModerator (ACC-07a, ACC-13)', () => {
  const dto = {
    email: 'mod@test.com',
    password: 'Secret123',
    firstName: 'Mo',
    lastName: 'D',
    providerType: ProviderType.Airline,
    providerId: '507f1f77bcf86cd799439011',
  };

  const build = (providerExists = true) => {
    const users = {
      exists: vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(false),
      create: vi
        .fn()
        .mockImplementation((doc: Record<string, unknown>) =>
          Promise.resolve({ ...doc, toObject: () => doc }),
        ),
    };
    const airlines = { exists: vi.fn().mockResolvedValue(providerExists) };
    const hotels = { exists: vi.fn() };
    const audit = { log: vi.fn().mockResolvedValue(undefined) };
    const notifications = { create: vi.fn(), createMany: vi.fn() };
    const service = new AdminAccountsService(
      users as never,
      airlines as never,
      hotels as never,
      audit as never,
      notifications as never,
    );
    return { service, users, airlines, hotels };
  };

  it('sets mustChangePassword on the new moderator', async () => {
    const { service, users } = build();

    await service.createModerator('admin1', dto as never);

    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ mustChangePassword: true }),
    );
  });

  it('rejects a providerId that does not exist with 400', async () => {
    const { service, users, airlines } = build(false);

    await expect(service.createModerator('admin1', dto as never)).rejects.toThrow(
      BadRequestException,
    );
    expect(airlines.exists).toHaveBeenCalledWith({ _id: dto.providerId });
    expect(users.create).not.toHaveBeenCalled();
  });
});
