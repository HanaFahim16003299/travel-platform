// Rows REP1-REP4 and LOG1.
import { AuditLogService } from '../../audit-logs/audit-log.service.js';
import { ReportTargetType } from '../../blog/blog.constants.js';
import { ContentReport } from '../../blog/schemas/content-report.schema.js';
import { Role } from '../../common/enums/index.js';
import { User } from '../../users/schemas/user.schema.js';
import { ACCOUNTS } from '../seed.config.js';
import { seedId, type SeedContext } from '../seed-context.js';

export async function seedModeration(ctx: SeedContext, reportedItineraryId: string) {
  const report = (key: string, reporter: string, targetType: ReportTargetType, targetId: string, reason: string) => ({
    _id: seedId(key),
    reporter: seedId(reporter),
    targetType,
    targetId,
    reason,
  });
  await ctx.model(ContentReport).create([
    report('REP1', 'U1', ReportTargetType.Post, String(seedId('P5')), 'The prices in this post are wrong.'),
    report('REP2', 'U2', ReportTargetType.Comment, String(seedId('C2')), 'This comment is advertising.'),
    report('REP3', 'M3', ReportTargetType.Review, String(seedId('RV1-12')), 'This review is unfair.'),
    report('REP4', 'U7', ReportTargetType.Itinerary, reportedItineraryId, 'This trip copies my text.'),
  ]);

  const admin = await ctx.model(User).findOne({ role: Role.Admin }).lean();
  if (!admin) throw new Error('No admin account: set ADMIN_EMAIL and ADMIN_PASSWORD in .env');
  for (const { key } of ACCOUNTS.filter(({ provider }) => provider))
    await ctx.service(AuditLogService).log({
      actorId: String(admin._id),
      actorRole: Role.Admin,
      action: 'MODERATOR_CREATED',
      targetType: 'user',
      targetId: String(seedId(key)),
    });
}
