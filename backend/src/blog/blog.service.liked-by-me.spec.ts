// Added by Mohamed Hesham: BLG-06
import { describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { BlogService } from './blog.service.js';
import { PostStatus } from './blog.constants.js';
import { Role } from '../common/enums/index.js';

vi.mock('../users/schemas/user.schema.js', () => ({ User: { name: 'User' } }));
vi.mock('./schemas/post.schema.js', () => ({ Post: { name: 'Post' } }));
vi.mock('./schemas/like.schema.js', () => ({ Like: { name: 'Like' } }));
vi.mock('../itineraries/public/public-itineraries.service.js', () => ({
  PublicItinerariesService: class {},
}));

const chain = (value: unknown) => {
  const query: Record<string, unknown> = {};
  query.select = () => query;
  query.lean = () => query;
  query.exec = async () => value;
  return query;
};

describe('BlogService.findOne likedByMe', () => {
  const postId = new Types.ObjectId();
  const viewerId = new Types.ObjectId().toString();
  const posts = {
    findById: () =>
      chain({ _id: postId, authorId: new Types.ObjectId(), status: PostStatus.Published, hidden: false }),
  };
  const users = { findById: () => chain(null) };
  const likes = { exists: vi.fn().mockResolvedValue({ _id: 'like' }) };
  const service = new BlogService(
    posts as never,
    users as never,
    {} as never,
    {} as never,
    likes as never,
  );

  it('is true when the logged-in viewer liked the post', async () => {
    const post = await service.findOne(String(postId), { id: viewerId, role: Role.User } as never);

    expect(post.likedByMe).toBe(true);
    expect(likes.exists).toHaveBeenCalledWith({
      userId: new Types.ObjectId(viewerId),
      postId,
    });
  });

  it('is false for a guest, without a lookup', async () => {
    likes.exists.mockClear();
    const post = await service.findOne(String(postId));

    expect(post.likedByMe).toBe(false);
    expect(likes.exists).not.toHaveBeenCalled();
  });
});
