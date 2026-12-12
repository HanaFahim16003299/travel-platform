// Client-side checks for the auth forms: Habiba Karim (F3, ACC-01, ACC-08).
// They mirror the backend rules so people get fast feedback, but the backend
// is the real authority and re-checks everything.

// Same rule as backend/src/common/password.ts: 8-64 characters, at least one letter and one digit.
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const PASSWORD_MESSAGE = 'Use 8-64 characters with at least one letter and one digit.';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string) => EMAIL_REGEX.test(value.trim());

// Backslashes and control characters (tab, newline...) are dangerous in a redirect:
// browsers quietly turn "/\evil.com" or "/<tab>/evil.com" into "//evil.com", which is another website.
const UNSAFE_CHARACTERS = /[\\\u0000-\u001f\u007f]/;
const DUMMY_ORIGIN = 'http://redirect-check.invalid';

/**
 * Only allow redirects to pages on this site, never to another website.
 * Returns a path such as "/blog?page=2", or "/" when the value is missing or unsafe.
 */
export function safeNext(next?: string | null): string {
  if (!next || !next.startsWith('/') || UNSAFE_CHARACTERS.test(next)) return '/';
  try {
    // Let the URL parser decide: if resolving the value against our own origin
    // ends up on a different origin, it was pointing to another site.
    const url = new URL(next, DUMMY_ORIGIN);
    if (url.origin !== DUMMY_ORIGIN) return '/';
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}
