// ACC-07a, ACC-13: while mustChangePassword is true, only PATCH
// /auth/change-password, GET /auth/me and POST /auth/logout stay reachable,
// expressed with a decorator rather than a path check.
// Changed by Mohamed Hesham: ACC-07a-ACC-13
import { describe, expect, it, vi } from 'vitest';
import { Reflector } from '@nestjs/core';
import { AuthController } from './auth.controller.js';
import { MUST_CHANGE_PASSWORD_EXEMPT_KEY } from './decorators.js';

vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));

const reflector = new Reflector();

describe('AuthController password-change exemptions (ACC-07a, ACC-13)', () => {
  it('exempts change-password, me and logout', () => {
    expect(
      reflector.get(MUST_CHANGE_PASSWORD_EXEMPT_KEY, AuthController.prototype.change),
    ).toBe(true);
    expect(reflector.get(MUST_CHANGE_PASSWORD_EXEMPT_KEY, AuthController.prototype.me)).toBe(
      true,
    );
    expect(
      reflector.get(MUST_CHANGE_PASSWORD_EXEMPT_KEY, AuthController.prototype.logout),
    ).toBe(true);
  });

  it('does not exempt register or login', () => {
    expect(
      reflector.get(MUST_CHANGE_PASSWORD_EXEMPT_KEY, AuthController.prototype.register),
    ).toBeFalsy();
    expect(
      reflector.get(MUST_CHANGE_PASSWORD_EXEMPT_KEY, AuthController.prototype.login),
    ).toBeFalsy();
  });
});
