// Fixed values of the evaluation seed list. Change data here, not in the steps.
import { Role } from '../common/enums/index.js';

/** Test password of every seeded account (the admin keeps ADMIN_PASSWORD). Synthetic data only. */
export const SEED_PASSWORD = process.env.SEED_PASSWORD ?? 'Travel2026seed';

export const emailOf = (key: string) => `${key.toLowerCase()}@seed.example.com`;

interface AccountRow {
  key: string;
  firstName: string;
  lastName: string;
  role: Role;
  suspended?: boolean;
  /** Seed id of the one provider a moderator manages. */
  provider?: string;
}

/** Rows U1-U7 and M1-M5. */
export const ACCOUNTS: AccountRow[] = [
  { key: 'U1', firstName: 'Omar', lastName: 'Main', role: Role.User },
  { key: 'U2', firstName: 'Salma', lastName: 'Second', role: Role.User },
  { key: 'U3', firstName: 'Karim', lastName: 'Suspended', role: Role.User, suspended: true },
  { key: 'U4', firstName: 'Laila', lastName: 'Locked', role: Role.User },
  { key: 'U5', firstName: 'Youssef', lastName: 'Disposable', role: Role.User },
  { key: 'U6', firstName: 'Nour', lastName: 'Tosuspend', role: Role.User },
  { key: 'U7', firstName: 'Hany', lastName: 'Reset', role: Role.User },
  { key: 'M1', firstName: 'Mona', lastName: 'Airline', role: Role.AirlineModerator, provider: 'AL1' },
  { key: 'M2', firstName: 'Tarek', lastName: 'Airline', role: Role.AirlineModerator, provider: 'AL2' },
  { key: 'M3', firstName: 'Dina', lastName: 'Hotel', role: Role.HotelModerator, provider: 'H1' },
  { key: 'M4', firstName: 'Sherif', lastName: 'Hotel', role: Role.HotelModerator, provider: 'H2' },
  { key: 'M5', firstName: 'Rana', lastName: 'Airline', role: Role.AirlineModerator, provider: 'AL4' },
];

/** Cancellation tiers of the seeded providers: [days before, refund percent]. */
export const TIERS = [
  [7, 100],
  [3, 50],
  [1, 20],
] as const;
