// Added by Mohamed Hesham: ACC-06, ACC-19
import type { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

/** How long a session survives without an authenticated request. */
const idleMinutes = () => Number(process.env.JWT_EXPIRES_MINUTES ?? 30);
const accessMinutes = () => Math.min(15, idleMinutes());

export interface SessionPayload {
  sub: string;
  role: string;
  /** The user's tokenVersion; bumping it on the server revokes every token. */
  tv: number;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export function signSession(
  jwt: JwtService,
  { sub, role, tv }: SessionPayload,
): SessionTokens {
  return {
    accessToken: jwt.sign({ sub, role, tv }, { expiresIn: accessMinutes() * 60 }),
    refreshToken: jwt.sign(
      { sub, role, tv, typ: 'refresh' },
      { expiresIn: idleMinutes() * 60 },
    ),
  };
}

/** The payload of a valid access token, else of a valid refresh token, else null. */
export async function readSession(
  jwt: JwtService,
  cookies: Record<string, string | undefined>,
): Promise<SessionPayload | null> {
  const candidates = [
    { token: cookies[ACCESS_COOKIE], isRefresh: false },
    { token: cookies[REFRESH_COOKIE], isRefresh: true },
  ];
  for (const { token, isRefresh } of candidates) {
    if (!token) continue;
    try {
      const payload = await jwt.verifyAsync<SessionPayload & { typ?: string }>(token);
      if ((payload.typ === 'refresh') === isRefresh) return payload;
    } catch {
      // Expired or tampered with: try the next one.
    }
  }
  return null;
}

const cookieOptions = () => ({
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
});

export function setSessionCookies(res: Response, tokens: SessionTokens) {
  res.cookie(ACCESS_COOKIE, tokens.accessToken, {
    ...cookieOptions(),
    maxAge: accessMinutes() * 60_000,
  });
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    ...cookieOptions(),
    maxAge: idleMinutes() * 60_000,
  });
}

export function clearSessionCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, cookieOptions());
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}
