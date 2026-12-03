// ACC-01: registering stores when the user accepted the terms and privacy policy.
// Changed by Mohamed Hesham: ACC-01
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

// Vitest does not emit the decorator metadata the real schema needs; this
// test only needs the model, supplied directly below. Same workaround as
// users.controller.spec.ts.
vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

describe('AuthService.register (ACC-01)', () => {
  it('stores termsAcceptedAt on the new user', async () => {
    const users = {
      exists: vi.fn().mockResolvedValue(false),
      create: vi.fn().mockImplementation((doc: Record<string, unknown>) =>
        Promise.resolve({ ...doc, toObject: () => doc }),
      ),
    };
    const service = new AuthService({} as never, users as never);

    await service.register({
      email: 'traveler@test.com',
      password: 'Secret123',
      firstName: 'Ada',
      lastName: 'Lovelace',
      acceptTerms: true,
    } as never);

    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ termsAcceptedAt: expect.any(Date) }),
    );
  });
});

// Added by Mohamed Hesham: ACC-06
describe('AuthService.logoutSession (ACC-06)', () => {
  const build = (payload: unknown) => {
    const jwt = {
      verifyAsync: payload
        ? vi.fn().mockResolvedValue(payload)
        : vi.fn().mockRejectedValue(new Error('jwt expired')),
    };
    const users = { updateOne: vi.fn().mockResolvedValue({}) };
    return { users, service: new AuthService(jwt as never, users as never) };
  };

  it('revokes the tokens of a still-current session', async () => {
    const { service, users } = build({ sub: 'u1', tv: 3, typ: 'refresh' });
    await service.logoutSession({ refresh_token: 't' });
    // tv in the filter: a stale cookie must not end the newer sessions.
    expect(users.updateOne).toHaveBeenCalledWith(
      { _id: 'u1', tokenVersion: 3 },
      { $inc: { tokenVersion: 1 } },
    );
  });

  it('does nothing for expired or missing cookies', async () => {
    const { service, users } = build(null);
    await service.logoutSession({ access_token: 'old' });
    await service.logoutSession(undefined);
    expect(users.updateOne).not.toHaveBeenCalled();
  });
});
