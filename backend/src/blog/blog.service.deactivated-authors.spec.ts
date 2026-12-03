// ACC-12 (posts only): posts of deactivated users must not appear in the
// post list, search, tag page or author page, and a single post returns
// 404 to everyone except an admin.
// Changed by Mohamed Hesham: ACC-12
import { describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { NotFoundException } from '@nestjs/common';
import { BlogService } from './blog.service.js';
import { AccountStatus, Role } from '../common/enums/index.js';
import { PostStatus } from './blog.constants.js';

vi.mock('../users/schemas/user.schema.js', () => ({
  User: { name: 'User' },
  UserSchema: {},
}));
vi.mock('./schemas/post.schema.js', () => ({
  Post: { name: 'Post' },
  PostSchema: {},
}));
vi.mock('../itineraries/public/public-itineraries.service.js', () => ({
  PublicItinerariesService: class {},
}));

describe('BlogService hides deactivated authors (ACC-12, posts only)', () => {
  it('excludes posts of deactivated authors from the published list/search/tag query', async () => {
    const deactivatedId = new Types.ObjectId();
    const users = {
      distinct: vi.fn().mockResolvedValue([deactivatedId]),
      collection: { name: 'users' },
    };
    const posts = {
      aggregate: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue([]) }),
      countDocuments: vi.fn().mockResolvedValue(0),
    };
    const service = new BlogService(posts as never, users as never, {} as never, {} as never, {
      // Changed by Mohamed Hesham: BLG-06
      exists: vi.fn().mockResolvedValue(null),
    } as never);

    await service.findPublished({ page: 1, limit: 10 } as never);

    expect(users.distinct).toHaveBeenCalledWith('_id', { status: AccountStatus.Deactivated });
    const matchStage = posts.aggregate.mock.calls[0][0][0].$match;
    expect(JSON.stringify(matchStage)).toContain(String(deactivatedId));
    const countFilter = posts.countDocuments.mock.calls[0][0];
    expect(JSON.stringify(countFilter)).toContain(String(deactivatedId));
  });

  it('returns 404 for a post whose author is deactivated, for a non-admin', async () => {
    const authorId = new Types.ObjectId();
    const postId = new Types.ObjectId();
    const posts = {
      findById: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue({
            _id: postId,
            authorId,
            status: PostStatus.Published,
            hidden: false,
          }),
        }),
      }),
    };
    const users = {
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi
              .fn()
              .mockResolvedValue({ _id: authorId, status: AccountStatus.Deactivated }),
          }),
        }),
      }),
    };
    const service = new BlogService(posts as never, users as never, {} as never, {} as never, {
      // Changed by Mohamed Hesham: BLG-06
      exists: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(service.findOne(String(postId))).rejects.toThrow(NotFoundException);
  });

  it('still returns the post to an admin even when the author is deactivated', async () => {
    const authorId = new Types.ObjectId();
    const postId = new Types.ObjectId();
    const post = {
      _id: postId,
      authorId,
      title: 't',
      body: 'b',
      tags: [],
      images: [],
      status: PostStatus.Published,
      hidden: false,
      likeCount: 0,
      commentCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const posts = {
      findById: vi.fn().mockReturnValue({
        lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(post) }),
      }),
    };
    const users = {
      findById: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockReturnValue({
            exec: vi.fn().mockResolvedValue({
              _id: authorId,
              firstName: 'Ada',
              lastName: 'Lovelace',
              status: AccountStatus.Deactivated,
            }),
          }),
        }),
      }),
    };
    const service = new BlogService(posts as never, users as never, {} as never, {} as never, {
      // Changed by Mohamed Hesham: BLG-06
      exists: vi.fn().mockResolvedValue(null),
    } as never);
    // Changed by Mohamed Hesham: BLG-06 - a real ObjectId, as sessions carry.
    const admin = { id: String(new Types.ObjectId()), role: Role.Admin } as never;

    const result = await service.findOne(String(postId), admin);

    expect(result.title).toBe('t');
  });
});
