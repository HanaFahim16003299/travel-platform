// Added by Mohamed Hesham: ACC-17
import { describe, expect, it, vi } from 'vitest';
import { BookingNamesService } from './booking-names.service.js';
import { BookingType } from '../payments/enums/payment.enums.js';

vi.mock('../users/schemas/user.schema.js', () => ({ User: { name: 'User' } }));
vi.mock('../airlines/schemas/airline.schema.js', () => ({ Airline: { name: 'Airline' } }));
vi.mock('../hotels/schemas/hotel.schema.js', () => ({ Hotel: { name: 'Hotel' } }));

const model = (docs: unknown[]) => ({
  find: vi.fn(() => ({ select: () => ({ lean: async () => docs }) })),
});

describe('BookingNamesService', () => {
  it('adds the user and provider names beside the ids', async () => {
    const service = new BookingNamesService(
      model([{ _id: 'u1', firstName: 'Ada', lastName: 'Lovelace' }]) as never,
      model([{ _id: 'a1', name: 'Nile Air' }]) as never,
      model([{ _id: 'h1', name: 'Grand Hotel' }]) as never,
    );

    const rows = await service.withNames([
      { bookingType: BookingType.Flight, userId: 'u1', provider: 'a1' },
      { bookingType: BookingType.Hotel, userId: 'gone', provider: 'h1' },
    ]);

    expect(rows).toEqual([
      expect.objectContaining({ userId: 'u1', userName: 'Ada Lovelace', providerName: 'Nile Air' }),
      expect.objectContaining({ userId: 'gone', userName: null, providerName: 'Grand Hotel' }),
    ]);
  });
});
