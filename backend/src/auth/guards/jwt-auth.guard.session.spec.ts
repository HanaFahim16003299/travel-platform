// Added by Mohamed Hesham: ACC-06, ACC-19
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { signSession } from '../session.js';
import { AccountStatus, Role } from '../../common/enums/index.js';

vi.mock('../../users/schemas/user.schema.js', () => ({ User: { name: 'User' } }));

const MINUTE = 60_000;
const jwt = new JwtService({ secret: 'test-secret' });

describe('JwtAuthGuard session (ACC-06, ACC-19)', () => {
  const user = {
    _id: 'u1',
    email: 'u@test.com',
    role: Role.User,
    status: AccountStatus.Active,
    tokenVersion: 0,
  };
  const users = { findById: () => ({ lean: async () => user }) };
  const guard = new JwtAuthGuard(jwt, users as never);
  let jar: Record<string, string>;
  let options: Record<string, Record<string, unknown>>;

  const request = () => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ cookies: { ...jar } }),
        getResponse: () => ({
          cookie: (name: string, value: string, opts: Record<string, unknown>) => {
            jar[name] = value;
            options[name] = opts;
          },
        }),
      }),
    } as never;
    return guard.canActivate(ctx);
  };
  const wait = (minutes: number) => vi.advanceTimersByTime(minutes * MINUTE);

  beforeEach(() => {
    vi.useFakeTimers();
    user.tokenVersion = 0;
    const session = signSession(jwt, { sub: 'u1', role: Role.User, tv: 0 });
    jar = { access_token: session.accessToken, refresh_token: session.refreshToken };
    options = {};
  });

  it('keeps an active session alive well past 30 minutes', async () => {
    for (let i = 0; i < 4; i++) {
      wait(20);
      await expect(request()).resolves.toBe(true);
    }
  });

  it('expires a session after 30 minutes without a request', async () => {
    wait(31);
    await expect(request()).rejects.toThrow('Session expired or invalid');
  });

  it('sets both cookies httpOnly, Secure and SameSite', async () => {
    await request();
    for (const name of ['access_token', 'refresh_token'])
      expect(options[name]).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax' });
  });

  it('rejects a refresh token that was revoked by logout', async () => {
    delete jar.access_token;
    user.tokenVersion = 1;
    await expect(request()).rejects.toThrow('Session expired or invalid');
  });

  it('does not accept a refresh token as an access token', async () => {
    jar = { access_token: jar.refresh_token };
    await expect(request()).rejects.toThrow('Session expired or invalid');
  });
});
