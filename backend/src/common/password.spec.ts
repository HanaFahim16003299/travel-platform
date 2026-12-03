// ACC-01: shared password rule - 8-64 characters, at least one letter and
// one digit (case-mixing is not required).
// Changed by Mohamed Hesham: ACC-01
import { describe, expect, it } from 'vitest';
import { PASSWORD_MESSAGE, PASSWORD_REGEX } from './password.js';

describe('PASSWORD_REGEX (ACC-01)', () => {
  it('accepts a password with at least one letter and one digit, 8+ chars', () => {
    expect(PASSWORD_REGEX.test('abcdefg1')).toBe(true);
    expect(PASSWORD_REGEX.test('alllower1')).toBe(true);
    expect(PASSWORD_REGEX.test('ALLUPPER1')).toBe(true);
  });

  it('rejects fewer than 8 characters', () => {
    expect(PASSWORD_REGEX.test('abc123')).toBe(false);
  });

  it('rejects a password with no letter', () => {
    expect(PASSWORD_REGEX.test('12345678')).toBe(false);
  });

  it('rejects a password with no digit', () => {
    expect(PASSWORD_REGEX.test('abcdefgh')).toBe(false);
  });

  it('rejects more than 64 characters', () => {
    expect(PASSWORD_REGEX.test('a1'.padEnd(65, 'a'))).toBe(false);
  });

  it('keeps the message in sync with the rule', () => {
    expect(PASSWORD_MESSAGE).toMatch(/8-64/);
  });
});
