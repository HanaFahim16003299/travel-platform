// Rows I1-I7, I3c and FX1. Built with the app's own services, so every rule is applied.
import { ExchangeRatesService } from '../../exchange-rates/exchange-rates.service.js';
import { ActivitiesService } from '../../itineraries/activities/activities.service.js';
import { BudgetsService } from '../../itineraries/budgets/budgets.service.js';
import { TransportCostsService } from '../../itineraries/budgets/transport-costs.service.js';
import { ItinerariesService } from '../../itineraries/core/itineraries.service.js';
import { BudgetCategory, ItineraryVisibility, MAX_ITINERARY_DAYS } from '../../itineraries/itinerary.constants.js';
import { PublicItinerariesService } from '../../itineraries/public/public-itineraries.service.js';
import { Activity } from '../../itineraries/schemas/activity.schema.js';
import { Itinerary } from '../../itineraries/schemas/itinerary.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';
import { storeImage } from '../seed-media.js';

interface TripRow {
  owner: string;
  title: string;
  country: string;
  /** Days after D. */
  startsIn: number;
  cities: string[];
  isPublic?: boolean;
}

/** Creates one itinerary and returns short helpers that fill its days (day 0 is the first). */
async function createTrip(ctx: SeedContext, { owner, title, country, startsIn, cities, isPublic }: TripRow) {
  const user = await ctx.actor(owner);
  const cityId = (key: string) => String(ctx.ref('city', key));
  await ctx.service(ItinerariesService).create(user, {
    title,
    description: 'Synthetic itinerary for testing.',
    countryIds: [String(ctx.ref('country', country))],
    startDate: ctx.dateText(startsIn),
    visibility: isPublic ? ItineraryVisibility.Public : ItineraryVisibility.Private,
    days: cities.map((city, i) => ({ cityId: cityId(city), title: `Day ${i + 1}`, notes: `Notes for day ${i + 1}` })),
  });
  const trip = await ctx.model(Itinerary).findOne({ ownerId: seedId(owner), title }).lean();
  if (!trip) throw new Error(`Itinerary "${title}" was not saved`);
  const id = String(trip._id);
  const dayId = (day: number) => String(trip.days[day]._id);

  return {
    id,
    activity: (day: number, name: string, price?: { cost: number; currency: string }) =>
      ctx
        .service(ActivitiesService)
        .add(user, id, dayId(day), { name, description: `${name}, planned for testing.`, time: '10:00', ...price }),
    budget: (day: number, category: BudgetCategory, amount: number) =>
      ctx.service(BudgetsService).add(user, id, dayId(day), { category, amount, currency: 'EGP' }),
    train: (day: number, from: string, to: string, amount: number) =>
      ctx.service(TransportCostsService).add(user, id, {
        dayId: dayId(day),
        mode: 'Train',
        fromCityId: cityId(from),
        toCityId: cityId(to),
        amount,
        currency: 'EGP',
      }),
  };
}

async function seedPrivatePlan(ctx: SeedContext) {
  const i1 = await createTrip(ctx, {
    owner: 'U1',
    title: 'Cairo and Luxor',
    country: 'EG',
    startsIn: 5,
    cities: ['cairo', 'cairo', 'luxor', 'luxor'],
  });
  const plan = ['Giza Pyramids and Sphinx', 'Old Cairo walk', 'Karnak Temple', 'Valley of the Kings'];
  for (const [day, name] of plan.entries()) await i1.activity(day, name);
}

async function seedPublicNileTrip(ctx: SeedContext) {
  const i2 = await createTrip(ctx, {
    owner: 'U1',
    title: 'Five days on the Nile',
    country: 'EG',
    startsIn: 20,
    cities: ['cairo', 'cairo', 'luxor', 'luxor', 'cairo'],
    isPublic: true,
  });
  const plan = ['Felucca ride', 'Giza Pyramids and Sphinx', 'Luxor Temple', 'West Bank tour', 'Khan el-Khalili'];
  for (const [day, name] of plan.entries()) await i2.activity(day, name, { cost: 200, currency: 'EGP' });
  await i2.budget(0, BudgetCategory.Food, 400);
  await i2.budget(0, BudgetCategory.Accommodation, 1500);
  await i2.train(2, 'cairo', 'luxor', 600);

  const activities = await ctx.model(Activity).find({ itineraryId: i2.id }).sort({ _id: 1 });
  for (const [i, activity] of activities.entries()) {
    activity.images = [storeImage(`trip-${(i % 3) + 1}.jpg`).url];
    await activity.save();
  }
}

async function seedLongTripAndClone(ctx: SeedContext) {
  const i3 = await createTrip(ctx, {
    owner: 'U1',
    title: 'Sixty days in Egypt',
    country: 'EG',
    startsIn: 30,
    cities: Array.from({ length: MAX_ITINERARY_DAYS }, (_, i) => (i < MAX_ITINERARY_DAYS / 2 ? 'cairo' : 'luxor')),
    isPublic: true,
  });
  await ctx.service(PublicItinerariesService).clone(await ctx.actor('U2'), i3.id, {}); // I3c
}

async function seedBudgetTrips(ctx: SeedContext) {
  // I4: 500 + 2,000 + 300 + 700 + 1,000 = 4,500 EGP, and nothing else.
  const i4 = await createTrip(ctx, { owner: 'U1', title: 'Budget trip', country: 'EG', startsIn: 15, cities: ['cairo', 'luxor'] });
  await i4.budget(0, BudgetCategory.Food, 500);
  await i4.budget(0, BudgetCategory.Accommodation, 2000);
  await i4.budget(0, BudgetCategory.InCityTransport, 300);
  await i4.activity(0, 'River dinner', { cost: 700, currency: 'EGP' });
  await i4.train(1, 'cairo', 'luxor', 1000);

  const i5 = await createTrip(ctx, { owner: 'U1', title: 'Mixed currency trip', country: 'EG', startsIn: 16, cities: ['cairo'] });
  await i5.budget(0, BudgetCategory.Food, 1000);
  await i5.activity(0, 'Desert safari', { cost: 50, currency: 'USD' });
}

/** Returns the id of I7, which REP4 reports. */
export async function seedItineraries(ctx: SeedContext): Promise<string> {
  await seedPrivatePlan(ctx); // I1
  await seedPublicNileTrip(ctx); // I2
  await seedLongTripAndClone(ctx); // I3, I3c
  await seedBudgetTrips(ctx); // I4, I5
  const weekend = { startsIn: 25, isPublic: true };
  await createTrip(ctx, { ...weekend, owner: 'U5', title: 'Dubai stopover', country: 'AE', cities: ['dubai', 'dubai'] }); // I6
  const i7 = await createTrip(ctx, { ...weekend, owner: 'U2', title: 'Paris weekend', country: 'FR', cities: ['paris', 'paris'] });

  const rates = await ctx.service(ExchangeRatesService).latest(); // FX1
  if (!rates?.rates.EGP) console.warn('FX1: no EGP exchange rate is cached. Check the internet connection.');
  return i7.id;
}
