// Added by Mohamed Hesham: FLT-03
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FlightsService } from './flights.service.js';
import { airportTimeToUtc, localDateOf } from './domain/airport-time.js';

const admin = { id: 'admin', email: 'a@test.com', role: 'admin' } as never;
const cairo = '507f1f77bcf86cd799439011';
const london = '507f1f77bcf86cd799439012';
const zones: Record<string, string> = {
  [cairo]: 'Africa/Cairo',
  [london]: 'Europe/London',
};

describe('airport local times (FLT-03)', () => {
  it('reads a time without offset as the airport local time', () => {
    expect(airportTimeToUtc('2099-01-15T01:30', 'Africa/Cairo')).toEqual(
      new Date('2099-01-14T23:30:00Z'),
    );
    expect(
      airportTimeToUtc('2099-01-15T10:00:00+03:00', 'Africa/Cairo'),
    ).toEqual(new Date('2099-01-15T07:00:00Z'));
    expect(() => airportTimeToUtc('2099-01-15', 'Africa/Cairo')).toThrow();
    expect(() =>
      airportTimeToUtc('2099-02-30T10:00', 'Africa/Cairo'),
    ).toThrow();
  });

  it('gives the calendar date at the airport', () => {
    expect(localDateOf(new Date('2099-01-14T23:30:00Z'), 'Africa/Cairo')).toBe(
      '2099-01-15',
    );
  });
});

describe('FlightsService.create schedule rules (FLT-03)', () => {
  let saved: Record<string, unknown> | undefined;
  const exists = vi.fn();
  function FlightModel(this: object, doc: Record<string, unknown>) {
    saved = doc;
    return { save: vi.fn().mockResolvedValue(doc) };
  }
  FlightModel.exists = exists;
  const service = new FlightsService(
    FlightModel as never,
    { findById: vi.fn().mockResolvedValue({ isActive: true }) } as never,
    {} as never,
    {
      airportsExist: vi.fn().mockResolvedValue(true),
      getAirport: vi.fn((id: string) =>
        Promise.resolve({ timeZone: zones[id] }),
      ),
    } as never,
  );
  const create = (departureTime: string, arrivalTime: string) =>
    service.create(
      {
        airlineId: '507f1f77bcf86cd799439015',
        flightNumber: 'ta1',
        departureAirportId: cairo,
        arrivalAirportId: london,
        departureTime,
        arrivalTime,
        cabins: [],
      },
      admin,
    );

  beforeEach(() => {
    saved = undefined;
    exists.mockReset().mockResolvedValue(null);
  });

  it('stores local times as UTC with the local departure date', async () => {
    await create('2099-01-15T01:30', '2099-01-15T05:00');

    expect(saved).toMatchObject({
      departureTime: new Date('2099-01-14T23:30:00Z'),
      arrivalTime: new Date('2099-01-15T05:00:00Z'),
      departureDate: '2099-01-15',
    });
  });

  it('rejects a departure in the past', async () => {
    await expect(
      create('2020-01-15T01:30', '2020-01-15T05:00'),
    ).rejects.toThrow('Departure time must be in the future');
  });

  it('rejects the same flight number on the same local date only', async () => {
    exists.mockResolvedValue({ _id: 'other' });

    await expect(
      create('2099-01-15T01:30', '2099-01-15T05:00'),
    ).rejects.toThrow('already exists for this airline on that date');
    expect(exists.mock.calls[0][0]).toMatchObject({
      flightNumber: 'TA1',
      departureTime: {
        $gte: new Date('2099-01-14T22:00:00Z'),
        $lt: new Date('2099-01-15T22:00:00Z'),
      },
    });
  });
});
