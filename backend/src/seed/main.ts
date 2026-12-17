// Evaluation seed. The commands and the accounts are explained in data/seed/README.md.
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { parseArgs } from 'node:util';
import { AppModule } from '../app.module.js';
import { User } from '../users/schemas/user.schema.js';
import { SeedContext, seedId } from './seed-context.js';
import { parseEvaluationDate } from './seed-dates.js';
import { writeUploadTestFiles } from './seed-media.js';
import { seedAccounts } from './steps/accounts.js';
import { seedBlog } from './steps/blog.js';
import { seedBookings } from './steps/bookings.js';
import { seedFlights, timeZoneFlightTimes } from './steps/flights.js';
import { seedHistory } from './steps/history.js';
import { seedHotels } from './steps/hotels.js';
import { seedItineraries } from './steps/itineraries.js';
import { seedModeration } from './steps/moderation.js';
import { resetDatabase } from './steps/reset.js';
import { applyShortLived } from './steps/short-lived.js';

async function seedBase(ctx: SeedContext) {
  if (await ctx.model(User).exists({ _id: seedId('U1') }))
    throw new Error('This database is already seeded. Run "npm run seed:reset" first.');
  await seedAccounts(ctx);
  await seedFlights(ctx);
  await seedHotels(ctx);
  await seedHistory(ctx);
  await seedBlog(ctx);
  const reportedItineraryId = await seedItineraries(ctx);
  await seedModeration(ctx, reportedItineraryId);
  console.log(`F7: ${await timeZoneFlightTimes(ctx)}`);
  console.log('EMPTY: there is no flight from HND (Tokyo) to RUH (Riyadh) on any date');
  console.log(`IMG: upload test files are in data/seed/images and ${writeUploadTestFiles()}`);
}

async function run() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { date: { type: 'string' }, db: { type: 'string' } },
  });
  const commands = new Map<string, (ctx: SeedContext) => Promise<void>>([
    ['base', seedBase],
    ['bookings', seedBookings],
    ['reapply', applyShortLived],
    ['reset', (ctx) => resetDatabase(ctx, values.db)],
  ]);
  const command = commands.get(positionals[0]);
  if (!command) throw new Error(`Unknown command "${positionals[0]}". Use one of: ${[...commands.keys()].join(', ')}`);

  const date = parseEvaluationDate(values.date);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const ctx = new SeedContext(app, date);
    console.log(`Database "${ctx.connection.name}", evaluation date D = ${date}`);
    await command(ctx);
    console.log('Done.');
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
