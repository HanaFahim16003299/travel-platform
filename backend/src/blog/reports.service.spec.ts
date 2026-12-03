// Added by Mohamed Hesham: GEN-09, GEN-10
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { ReportsService } from './reports.service.js';
import { ReportAction, ReportStatus, ReportTargetType } from './blog.constants.js';

// These transitively load Mongoose schemas that Vitest cannot build; the tests supply mocks.
vi.mock('../users/schemas/user.schema.js', () => ({ User: { name: 'User' } }));
vi.mock('./blog-integrations.js', () => ({ BlogIntegrations: class {} }));
vi.mock('../reviews/review-moderation.service.js', () => ({
  ReviewModerationService: class {},
}));
vi.mock('./itinerary-report-target.service.js', () => ({
  ItineraryReportTarget: class {},
}));

const ADMIN = new Types.ObjectId().toString();
const AUTHOR = new Types.ObjectId().toString();
const TARGET = new Types.ObjectId().toString();

const target = () => ({
  assertReportable: vi.fn().mockResolvedValue(undefined),
  describe: vi.fn().mockResolvedValue({ id: TARGET }),
  setHidden: vi.fn().mockResolvedValue(AUTHOR),
  remove: vi.fn().mockResolvedValue(AUTHOR),
});

describe('ReportsService with reviews and itineraries', () => {
  const reports = {
    create: vi.fn(),
    findById: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };
  const integrations = { logAudit: vi.fn(), notifyAuthor: vi.fn() };
  const reviews = target();
  const itineraries = target();
  let service: ReportsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ReportsService(
      reports as never,
      {} as never,
      {} as never,
      {} as never,
      integrations as never,
      reviews as never,
      itineraries as never,
      {} as never,
    );
  });

  it.each([
    [ReportTargetType.Review, reviews],
    [ReportTargetType.Itinerary, itineraries],
  ])('GEN-09 reports a %s that is reportable', async (type, handler) => {
    await service.submit(AUTHOR, type, TARGET, { reason: 'spam' });

    expect(handler.assertReportable).toHaveBeenCalledWith(TARGET);
    expect(reports.create.mock.calls[0][0]).toMatchObject({ targetType: type });
  });

  it('GEN-09 allows one report per item', async () => {
    reports.create.mockRejectedValueOnce({ code: 11000 });

    await expect(
      service.submit(AUTHOR, ReportTargetType.Review, TARGET, { reason: 'x' }),
    ).rejects.toThrow('already reported');
  });

  it('GEN-10 resolves an itinerary report by hiding, with an audit entry', async () => {
    const report = {
      _id: new Types.ObjectId(),
      status: ReportStatus.Pending,
      targetType: ReportTargetType.Itinerary,
      targetId: new Types.ObjectId(TARGET),
    };
    reports.findById.mockResolvedValue(report);
    reports.findOneAndUpdate.mockResolvedValue(report);

    await service.review(ADMIN, String(report._id), { action: ReportAction.Hide });

    expect(itineraries.setHidden).toHaveBeenCalledWith(TARGET);
    expect(integrations.logAudit.mock.calls[0][0]).toMatchObject({
      action: 'CONTENT_HIDDEN',
      targetType: ReportTargetType.Itinerary,
    });
  });

  it('GEN-10 hides content directly, without a report', async () => {
    await service.hideContent(ADMIN, ReportTargetType.Review, TARGET);

    expect(reviews.setHidden).toHaveBeenCalledWith(TARGET);
    expect(integrations.logAudit.mock.calls[0][0]).toMatchObject({
      actorId: ADMIN,
      action: 'CONTENT_HIDDEN',
    });
    expect(integrations.notifyAuthor.mock.calls[0][0]).toMatchObject({ userId: AUTHOR });
  });

  it('GEN-10 deletes a review directly', async () => {
    await service.deleteContent(ADMIN, ReportTargetType.Review, TARGET);

    expect(reviews.remove).toHaveBeenCalledWith(TARGET);
    expect(integrations.logAudit.mock.calls[0][0]).toMatchObject({ action: 'CONTENT_DELETED' });
  });

  it('GEN-10 lets an admin view one item, hidden or not', async () => {
    await expect(service.viewContent(ReportTargetType.Itinerary, TARGET)).resolves.toEqual({
      id: TARGET,
    });
    itineraries.describe.mockResolvedValueOnce(null);
    await expect(service.viewContent(ReportTargetType.Itinerary, TARGET)).rejects.toThrow(
      'Content not found',
    );
  });
});

// Added by Mohamed Hesham: GEN-05
describe('ReportsService list shape (GEN-05)', () => {
  it('answers with data and meta', async () => {
    const query: Record<string, unknown> = {};
    for (const step of ['sort', 'skip', 'limit', 'lean']) query[step] = vi.fn(() => query);
    query.exec = vi.fn().mockResolvedValue([]);
    const reports = { find: vi.fn(() => query), countDocuments: vi.fn().mockResolvedValue(0) };
    const service = new ReportsService(
      reports as never, {} as never, {} as never, {} as never,
      {} as never, {} as never, {} as never, {} as never,
    );

    const result = await service.list({ page: 1, limit: 10 } as never);

    expect(result).toEqual({ data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } });
  });
});
