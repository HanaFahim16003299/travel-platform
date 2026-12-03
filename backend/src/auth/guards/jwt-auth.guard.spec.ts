// ACC-07a, ACC-13: req.user must carry mustChangePassword so
// MustChangePasswordGuard can read it.
// Changed by Mohamed Hesham: ACC-07a-ACC-13
import { describe, expect, it, vi } from 'vitest';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { AccountStatus, Role } from '../../common/enums/index.js';

vi.mock('../../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

describe('JwtAuthGuard (ACC-07a, ACC-13)', () => {
  it('puts mustChangePassword on req.user', async () => {
    const jwt = { verifyAsync: vi.fn().mockResolvedValue({ sub: 'u1', tv: 0 }) };
    const users = {
      findById: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          _id: 'u1',
          email: 'mod@test.com',
          role: Role.AirlineModerator,
          status: AccountStatus.Active,
          tokenVersion: 0,
          mustChangePassword: true,
        }),
      }),
    };
    const guard = new JwtAuthGuard(jwt as never, users as never);
    const req: Record<string, unknown> = { cookies: { access_token: 'token' } };
    const ctx = { switchToHttp: () => ({ getRequest: () => req }) } as never;

    await guard.canActivate(ctx);

    expect((req.user as { mustChangePassword: boolean }).mustChangePassword).toBe(true);
  });
});
