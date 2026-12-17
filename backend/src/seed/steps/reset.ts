// Empties every collection except the reference data and the admin account.
import { Role } from '../../common/enums/index.js';
import { User } from '../../users/schemas/user.schema.js';
import type { SeedContext } from '../seed-context.js';

const KEPT_COLLECTIONS = new Set(['countries', 'cities', 'airports', 'attractions', 'users']);

/** `confirmedName` must be the name of the connected database, so the wrong one is never emptied. */
export async function resetDatabase(ctx: SeedContext, confirmedName: string | undefined) {
  const { name, db } = ctx.connection;
  if (!db) throw new Error('The database is not connected');
  if (confirmedName !== name)
    throw new Error(`This deletes the data in "${name}". To confirm, run: npm run seed:reset -- --db=${name}`);

  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  for (const collection of collections)
    if (!KEPT_COLLECTIONS.has(collection.name)) await db.collection(collection.name).deleteMany({});
  await ctx.model(User).deleteMany({ role: { $ne: Role.Admin } });
  console.log(`"${name}" is empty again. The admin and the reference data were kept.`);
}
