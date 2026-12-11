// Client-side checks for the auth forms: Habiba Karim (F3, ACC-01, ACC-08).
// They mirror the backend rules so people get fast feedback, but the backend
// is the real authority and re-checks everything.

// Same rule as backend/src/common/password.ts: 8-64 characters, at least one letter and one digit.
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const PASSWORD_MESSAGE = 'Use 8-64 characters with at least one letter and one digit.';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (value: string) => EMAIL_REGEX.test(value.trim());

/** Only allow redirects to pages on this site, never to another website. */
export function safeNext(next?: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}
