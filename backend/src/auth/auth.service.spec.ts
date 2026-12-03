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
