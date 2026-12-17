// Rows U1-U7 and M1-M5. A1 is created by AdminSeedService when the app starts.
import bcrypt from 'bcrypt';
import { PLATFORM_CURRENCY } from '../../common/constants/currency.js';
import { AccountStatus, ProviderType, Role } from '../../common/enums/index.js';
import { User } from '../../users/schemas/user.schema.js';
import { ACCOUNTS, emailOf, SEED_PASSWORD } from '../seed.config.js';
import { seedId, type SeedContext } from '../seed-context.js';

export async function seedAccounts(ctx: SeedContext) {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);
  await ctx.model(User).create(
    ACCOUNTS.map(({ key, firstName, lastName, role, suspended, provider }) => ({
      _id: seedId(key),
      email: emailOf(key),
      passwordHash,
      firstName,
      lastName,
      role,
      preferences: { currency: PLATFORM_CURRENCY, language: 'en' },
      status: suspended ? AccountStatus.Suspended : AccountStatus.Active,
      termsAcceptedAt: new Date(),
      ...(provider && {
        assignedProvider: {
          type: role === Role.AirlineModerator ? ProviderType.Airline : ProviderType.Hotel,
          providerId: seedId(provider),
        },
      }),
    })),
  );
  // A1 was created at startup and may still carry an older default currency.
  await ctx.model(User).updateMany({ role: Role.Admin }, { $set: { 'preferences.currency': PLATFORM_CURRENCY } });
}
