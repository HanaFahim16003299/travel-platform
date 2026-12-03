// ACC-01: registration requires explicit terms/privacy consent and a
// compliant password.
// Changed by Mohamed Hesham: ACC-01
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './auth.dto.js';

const errorsOf = async (body: object) =>
  (await validate(plainToInstance(RegisterDto, body))).map((e) => e.property);

const validBody = {
  email: 'traveler@test.com',
  password: 'Secret123',
  firstName: 'Ada',
  lastName: 'Lovelace',
  acceptTerms: true,
};

describe('RegisterDto (ACC-01)', () => {
  it('accepts a valid registration with terms accepted', async () => {
    expect(await errorsOf(validBody)).toEqual([]);
  });

  it('rejects when acceptTerms is missing', async () => {
    const { acceptTerms, ...body } = validBody;
    expect(acceptTerms).toBe(true); // keeps the destructure from being flagged unused
    expect(await errorsOf(body)).toContain('acceptTerms');
  });

  it('rejects when acceptTerms is false', async () => {
    expect(await errorsOf({ ...validBody, acceptTerms: false })).toContain('acceptTerms');
  });

  it('rejects a password without a digit, or shorter than 8 characters', async () => {
    expect(await errorsOf({ ...validBody, password: 'abcdefgh' })).toContain('password');
    expect(await errorsOf({ ...validBody, password: 'a1' })).toContain('password');
  });
});
