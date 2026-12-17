// Rows AL1, AL2, AL4 and F1-F11.
import { Airline } from '../../airlines/schemas/airline.schema.js';
import { PLATFORM_CURRENCY } from '../../common/constants/currency.js';
import { airportTimeToUtc, localDateTimeOf } from '../../flights/domain/airport-time.js';
import { CabinClass, Flight, FlightStatus } from '../../flights/schemas/flight.schema.js';
import { Airport } from '../../reference-data/schemas/airport.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';
import { storeImage } from '../seed-media.js';
import { TIERS } from '../seed.config.js';

interface FlightRow {
  key: string;
  airline: string;
  number: string;
  from: string;
  to: string;
  /** Days after D; the clock times are local to each airport. */
  day: number;
  departs: string;
  arrives: string;
  arrivesNextDay?: boolean;
  economySeats?: number;
  business?: boolean;
}

const FLIGHTS: FlightRow[] = [
  { key: 'F1', airline: 'AL1', number: 'NW101', from: 'CAI', to: 'LXR', day: 5, departs: '09:00', arrives: '10:10', business: true },
  { key: 'F2', airline: 'AL1', number: 'NW102', from: 'LXR', to: 'CAI', day: 9, departs: '18:00', arrives: '19:10', business: true },
  { key: 'F3', airline: 'AL1', number: 'NW103', from: 'CAI', to: 'RUH', day: 6, departs: '11:00', arrives: '14:30', economySeats: 1 },
  { key: 'F4', airline: 'AL1', number: 'NW104', from: 'CAI', to: 'DXB', day: 5, departs: '20:00', arrives: '01:30', arrivesNextDay: true },
  { key: 'F5', airline: 'AL1', number: 'NW105', from: 'CAI', to: 'CDG', day: 7, departs: '08:00', arrives: '11:50' },
  { key: 'F6', airline: 'AL1', number: 'NW106', from: 'CAI', to: 'DXB', day: -3, departs: '10:00', arrives: '15:30' },
  { key: 'F7', airline: 'AL1', number: 'NW107', from: 'CAI', to: 'JFK', day: 12, departs: '10:00', arrives: '15:00' },
  { key: 'F8', airline: 'AL2', number: 'SK201', from: 'LHR', to: 'CDG', day: 6, departs: '12:00', arrives: '14:20' },
  { key: 'F9', airline: 'AL4', number: 'DA401', from: 'CAI', to: 'FRA', day: 6, departs: '07:00', arrives: '10:30' },
  { key: 'F10', airline: 'AL2', number: 'SK210', from: 'DXB', to: 'CAI', day: 5, departs: '08:00', arrives: '10:15' },
  { key: 'F11', airline: 'AL2', number: 'SK211', from: 'CAI', to: 'DXB', day: 8, departs: '21:00', arrives: '02:30', arrivesNextDay: true },
];

function cabin(cabinClass: CabinClass, capacity: number, price: number, freeCheckedBags: number, checkedBagWeightKg: number) {
  return { cabinClass, capacity, availableSeats: capacity, price, currency: PLATFORM_CURRENCY, freeCheckedBags, checkedBagWeightKg };
}

async function seedAirlines(ctx: SeedContext) {
  const tiers = TIERS.map(([daysBefore, refundPercent]) => ({ daysBefore, refundPercent }));
  const airline = (key: string, name: string, code: string) => ({
    _id: seedId(key),
    name,
    code,
    country: 'Egypt',
    description: `${name}, a synthetic airline for testing.`,
    logo: storeImage('airline-logo.png').url,
    baggagePolicy: { carryOnBags: 1, checkedBags: 1, checkedBagWeightKg: 23, extraBagPrice: 200, maxExtraBags: 2 },
    cancellationPolicy: { tiers },
  });
  await ctx.model(Airline).create([
    airline('AL1', 'Nile Wings', 'NW'),
    airline('AL2', 'Sky Delta', 'SK'),
    airline('AL4', 'Desert Air', 'DA'),
  ]);
}

export async function seedFlights(ctx: SeedContext) {
  await seedAirlines(ctx);
  const airports = await ctx.model(Airport).find().lean();
  const zones = new Map(airports.map((airport) => [airport.iataCode, airport.timeZone]));
  const toUtc = (local: string, iata: string) => airportTimeToUtc(local, zones.get(iata)!);

  await ctx.model(Flight).create(
    FLIGHTS.map((f) => {
      const departureDate = ctx.dateText(f.day);
      const arrivalDate = ctx.dateText(f.arrivesNextDay ? f.day + 1 : f.day);
      const cabins = [cabin(CabinClass.Economy, f.economySeats ?? 30, 1000, 1, 23)];
      if (f.business) cabins.push(cabin(CabinClass.Business, 8, 2000, 2, 32));
      return {
        _id: seedId(f.key),
        airlineId: seedId(f.airline),
        flightNumber: f.number,
        departureAirportId: ctx.ref('airport', f.from),
        arrivalAirportId: ctx.ref('airport', f.to),
        departureTime: toUtc(`${departureDate}T${f.departs}`, f.from),
        arrivalTime: toUtc(`${arrivalDate}T${f.arrives}`, f.to),
        departureDate,
        status: f.day < 0 ? FlightStatus.Departed : FlightStatus.Scheduled,
        cabins,
      };
    }),
  );
}

/** Row F7: the local and UTC times the evaluator asks for. */
export async function timeZoneFlightTimes(ctx: SeedContext) {
  const flight = await ctx.model(Flight).findById(seedId('F7')).lean();
  if (!flight) return 'not seeded';
  const show = (time: Date, zone: string) => `${localDateTimeOf(time, zone)} ${zone} = ${time.toISOString()}`;
  return (
    `${flight.flightNumber} departs ${show(flight.departureTime, 'Africa/Cairo')}, ` +
    `arrives ${show(flight.arrivalTime, 'America/New_York')}`
  );
}
