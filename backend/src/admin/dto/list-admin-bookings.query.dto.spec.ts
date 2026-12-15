import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { ListAdminBookingsQueryDto } from './list-admin-bookings.query.dto.js';

const errorsFor = (status: string) =>
  validate(plainToInstance(ListAdminBookingsQueryDto, { status }));

// Added by Mohamed Hesham: GEN-11
describe('ListAdminBookingsQueryDto status', () => {
  it.each(['Draft', 'Pending Payment', 'Confirmed', 'Completed', 'Expired', 'Cancelled'])(
    'accepts %s',
    async (status) => {
      expect(await errorsFor(status)).toEqual([]);
    },
  );

  it.each(['CONFIRMED', 'PENDING_PAYMENT', 'unknown'])('rejects %s', async (status) => {
    const errors = await errorsFor(status);
    expect(errors.map((e) => e.property)).toEqual(['status']);
  });
});
