// Added by Mohamed Hesham: FLT-05, GEN-01
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { FlightsService } from './flights.service.js';
import { FlightCancellationHooks } from './flight-cancellation.hooks.js';
import { FlightStatus } from './schemas/flight.schema.js';

const admin = { id: 'admin', email: 'a@test.com', role: 'admin' } as never;

describe('FlightsService.update bookings rules (FLT-05)', () => {
  const id = new Types.ObjectId().toString();
  const departureAirportId = '507f1f77bcf86cd799439011';
  const arrivalAirportId = '507f1f77bcf86cd799439012';
  const flight = {
    _id: id,
    airlineId: 'x',
    flightNumber: 'TA1',
    status: FlightStatus.Scheduled,
    departureAirportId,
    arrivalAirportId,
    departureTime: new Date('2099-01-15T10:00:00Z'),
    arrivalTime: new Date('2099-01-15T14:00:00Z'),
  };
  const flightModel = {
    findById: vi.fn().mockResolvedValue(flight),
    exists: vi.fn().mockResolvedValue(null),
    findByIdAndUpdate: vi.fn(() => ({
      lean: vi.fn().mockResolvedValue(flight),
    })),
  };
  const bookingModel = { exists: vi.fn() };
  const listener = {
    onFlightCancelled: vi.fn().mockResolvedValue(undefined),
    onFlightRescheduled: vi.fn().mockResolvedValue(undefined),
  };
  const hooks = new FlightCancellationHooks();
  hooks.register(listener);
  const service = new FlightsService(
    flightModel as never,
    {} as never,
    bookingModel as never,
    {
      airportsExist: vi.fn().mockResolvedValue(true),
      getAirport: vi.fn().mockResolvedValue({ timeZone: 'Africa/Cairo' }),
    } as never,
    hooks,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    bookingModel.exists.mockResolvedValue({ _id: 'booking' });
  });

  it('keeps the airports once the flight has a booking', async () => {
    await expect(
      service.update(
        id,
        { arrivalAirportId: '507f1f77bcf86cd799439013' },
        admin,
      ),
    ).rejects.toThrow('Airports cannot be changed');
    expect(flightModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('reports a time change with the new local times', async () => {
    await service.update(id, { departureTime: '2099-01-15T13:00' }, admin);

    expect(listener.onFlightRescheduled).toHaveBeenCalledWith({
      flightId: id,
      flightNumber: 'TA1',
      departureLocal: '2099-01-15 13:00',
      arrivalLocal: '2099-01-15 16:00',
      // Changed by Mohamed Hesham: FLT-05 - the UTC instants for stored bookings.
      departureAt: new Date('2099-01-15T11:00:00Z'),
      arrivalAt: new Date('2099-01-15T14:00:00Z'),
    });
  });

  it('says nothing when the times stay the same', async () => {
    await service.update(
      id,
      { departureTime: '2099-01-15T10:00:00Z', flightNumber: 'TA2' },
      admin,
    );

    expect(listener.onFlightRescheduled).not.toHaveBeenCalled();
  });
});
