// BLG-12: the author page also returns the author's public itineraries,
// reusing PublicItinerariesService.listByAuthor with the same page/limit.
// Changed by Mohamed Hesham: BLG-12
import { describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { BlogService } from './blog.service.js';

// Vitest does not emit the decorator metadata the real schemas need; these
// tests only need the models, supplied directly below. Same workaround as
// users.controller.spec.ts.
vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));
vi.mock('./schemas/post.schema.js', () => ({
  Post: { name: 'Post' },
  PostSchema: {},
}));
// Transitively imports the Itinerary mongoose schema, which hits the same
// Vitest decorator-metadata limitation; the test supplies its own mock instance.
vi.mock('../itineraries/public/public-itineraries.service.js', () => ({
  PublicItinerariesService: class {},
}));

describe('BlogService.findAuthorPage (BLG-12)', () => {
  it("adds the author's public itineraries without dropping the existing fields", async () => {
    const authorId = new Types.ObjectId();
    const author = {
      _id: authorId,
      firstName: 'Ada',
      lastName: 'Lovelace',
      createdAt: new Date('2024-01-01'),
    };
    const users = {
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(author) }),
        }),
      }),
      collection: { name: 'users' },
      distinct: vi.fn().mockResolvedValue([]),
    };
    const posts = {
      aggregate: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([{ _id: 'post1' }]) }),
      countDocuments: vi.fn().mockResolvedValue(1),
    };
    const itineraries = { data: [{ id: 'itin1' }], meta: { total: 1, page: 1, limit: 10 } };
    const publicItineraries = { listByAuthor: vi.fn().mockResolvedValue(itineraries) };
    const service = new BlogService(
      posts as never,
      users as never,
      {} as never,
      publicItineraries as never,
      // Changed by Mohamed Hesham: BLG-06
      {} as never,
    );

    const result = await service.findAuthorPage(String(authorId), {
      page: 1,
      limit: 10,
    } as never);

    expect(publicItineraries.listByAuthor).toHaveBeenCalledWith(
      String(authorId),
      expect.objectContaining({ page: 1, limit: 10 }),
    );
    expect(result.itineraries).toEqual(itineraries);
    expect(result.author).toEqual(
      expect.objectContaining({ id: String(authorId), firstName: 'Ada', lastName: 'Lovelace' }),
    );
    expect(result.posts).toBeDefined();
    // Changed by Mohamed Hesham: GEN-05
    expect(result.posts.data).toEqual([{ _id: 'post1' }]);
    expect(result.posts.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });
});

// Added by Mohamed Hesham: GEN-05
describe('BlogService.findMine list shape (GEN-05)', () => {
  it('answers with data and meta', async () => {
    const query: Record<string, unknown> = {};
    for (const step of ['select', 'sort', 'skip', 'limit', 'lean']) query[step] = vi.fn(() => query);
    query.exec = vi.fn().mockResolvedValue([{ _id: 'post1' }]);
    const posts = { find: vi.fn(() => query), countDocuments: vi.fn().mockResolvedValue(11) };
    const service = new BlogService(posts as never, {} as never, {} as never, {} as never, {} as never);

    const result = await service.findMine(String(new Types.ObjectId()), { page: 2, limit: 10 } as never);

    expect(result).toEqual({
      data: [{ _id: 'post1' }],
      meta: { total: 11, page: 2, limit: 10, totalPages: 2 },
    });
  });
});
