// Rows U4, HOLD-F5 and S1: they expire, so run this right before the evaluation slot.
import { JwtService } from '@nestjs/jwt';
import { REFRESH_COOKIE } from '../../auth/session.js';
import { User } from '../../users/schemas/user.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';
import { holdFlight } from './bookings.js';

const LOCK_MINUTES = 15;
const IDLE_SECONDS = 30 * 60;

/** S1: the refresh token of a U2 session last used 31 minutes ago, so it has already expired. */
async function inactiveSessionCookie(ctx: SeedContext) {
  const user = await ctx.model(User).findById(seedId('U2')).lean();
  if (!user) throw new Error('U2 is not seeded yet: run "npm run seed" first');
  const lastUsed = Math.floor(Date.now() / 1000) - IDLE_SECONDS - 60;
  const token = ctx
    .service(JwtService)
    .sign(
      { sub: String(user._id), role: user.role, tv: user.tokenVersion, typ: 'refresh', iat: lastUsed },
      { expiresIn: IDLE_SECONDS },
    );
  return `${REFRESH_COOKIE}=${token}`;
}

export async function applyShortLived(ctx: SeedContext) {
  const lockUntil = new Date(Date.now() + LOCK_MINUTES * 60_000);
  await ctx.model(User).updateOne({ _id: seedId('U4') }, { $set: { lockUntil, failedLoginAttempts: 0 } });
  console.log(`U4: locked until ${lockUntil.toISOString()}`);
  const hold = await holdFlight(ctx, 'U7', 'F5');
  console.log(`HOLD-F5: booking ${hold.id} of U7 holds one seat for 10 minutes`);
  console.log(`S1: expired cookie of U2: ${await inactiveSessionCookie(ctx)}`);
}
