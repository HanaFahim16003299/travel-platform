// Added by Mohamed Hesham: ACC-12
import { describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { LikesService } from './likes.service.js';

vi.mock('../users/schemas/user.schema.js', () => ({ User: { name: 'User' } }));
vi.mock('./schemas/post.schema.js', () => ({ Post: { name: 'Post' } }));
vi.mock('./schemas/like.schema.js', () => ({ Like: { name: 'Like' } }));

describe("LikesService on a deactivated user's post", () => {
  const likes = { create: vi.fn(), findOneAndDelete: vi.fn() };
  const posts = {
    findOne: vi.fn(() => ({
      select: () => ({
        lean: () => ({ exec: async () => ({ authorId: new Types.ObjectId() }) }),
      }),
    })),
  };
  const users = { exists: vi.fn().mockResolvedValue({ _id: 'x' }) };
  const service = new LikesService(likes as never, posts as never, users as never);
  const user = new Types.ObjectId().toString();
  const post = new Types.ObjectId().toString();

  it('ACC-12 refuses a like and an unlike', async () => {
    await expect(service.like(user, post)).rejects.toThrow('Post not found');
    await expect(service.unlike(user, post)).rejects.toThrow('Post not found');
    expect(likes.create).not.toHaveBeenCalled();
    expect(likes.findOneAndDelete).not.toHaveBeenCalled();
  });
});
