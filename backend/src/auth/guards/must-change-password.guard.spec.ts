// ACC-07a, ACC-13: while mustChangePassword is true, protected routes return
// 403 except the ones marked @AllowMustChangePassword().
// Changed by Mohamed Hesham: ACC-07a-ACC-13
import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { MustChangePasswordGuard } from './must-change-password.guard.js';

// decorators.ts (imported transitively) pulls in JwtAuthGuard, which imports
// the real user schema; Vitest does not emit the decorator metadata it
// needs. Same workaround as users.controller.spec.ts.
vi.mock('../../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

const ctxFor = (user: unknown) =>
  ({
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as never;

describe('MustChangePasswordGuard (ACC-07a, ACC-13)', () => {
  it('allows a user who does not need to change their password', () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(false) };
    const guard = new MustChangePasswordGuard(reflector as never);

    expect(guard.canActivate(ctxFor({ mustChangePassword: false }))).toBe(true);
  });

  it('blocks a user who must change their password', () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(false) };
    const guard = new MustChangePasswordGuard(reflector as never);

    expect(() => guard.canActivate(ctxFor({ mustChangePassword: true }))).toThrow(
      ForbiddenException,
    );
  });

  it('allows a route marked @AllowMustChangePassword even when the password must change', () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(true) };
    const guard = new MustChangePasswordGuard(reflector as never);

    expect(guard.canActivate(ctxFor({ mustChangePassword: true }))).toBe(true);
  });
});
