// ACC-09: profile updates reject blank first/last names.
// Changed by Mohamed Hesham: ACC-09
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProfileDto } from './users.dto.js';

const errorsOf = async (body: object) =>
  (await validate(plainToInstance(UpdateProfileDto, body))).map((e) => e.property);

describe('UpdateProfileDto (ACC-09)', () => {
  it('accepts a normal partial update', async () => {
    expect(await errorsOf({ firstName: 'Ada' })).toEqual([]);
  });

  it('rejects a blank first name', async () => {
    expect(await errorsOf({ firstName: '' })).toContain('firstName');
  });

  it('rejects a blank last name', async () => {
    expect(await errorsOf({ lastName: '' })).toContain('lastName');
  });

  // Changed by Mohamed Hesham: ACC-09 - spaces and null are not names either.
  it.each(['firstName', 'lastName'])('rejects a %s made of spaces', async (field) => {
    expect(await errorsOf({ [field]: '   ' })).toContain(field);
  });

  it.each(['firstName', 'lastName'])('rejects a null %s', async (field) => {
    expect(await errorsOf({ [field]: null })).toContain(field);
  });
});
