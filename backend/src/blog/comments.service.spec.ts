// Added by Mohamed Hesham: GEN-10, ACC-12
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import { CommentsService } from './comments.service.js';
import { Role } from '../common/enums/index.js';

vi.mock('../users/schemas/user.schema.js', () => ({ User: { name: 'User' } }));
vi.mock('./schemas/post.schema.js', () => ({ Post: { name: 'Post' } }));
vi.mock('./schemas/comment.schema.js', () => ({ Comment: { name: 'Comment' } }));

const chain = (value: unknown) => {
  const query: Record<string, unknown> = {};
  for (const step of ['select', 'sort', 'skip', 'limit', 'lean'])
    query[step] = vi.fn(() => query);
  query.exec = vi.fn().mockResolvedValue(value);
  return query;
};

const POST = new Types.ObjectId();
const AUTHOR = new Types.ObjectId();
const page = { page: 1, limit: 10 } as never;

describe('CommentsService.findForPost', () => {
  const comments = { find: vi.fn(), countDocuments: vi.fn() };
  const posts = { findOne: vi.fn() };
  const users = { find: vi.fn(), exists: vi.fn() };
  const service = new CommentsService(comments as never, posts as never, users as never);

  beforeEach(() => {
    vi.clearAllMocks();
    users.exists.mockResolvedValue(null);
    posts.findOne.mockReturnValue(chain({ _id: POST, authorId: AUTHOR }));
    comments.find.mockReturnValue(
      chain([{ _id: 'c1', authorId: AUTHOR, content: 'hi', hidden: false }]),
    );
    comments.countDocuments.mockResolvedValue(1);
    users.find.mockReturnValue(chain([{ _id: AUTHOR, firstName: 'Ada', lastName: 'L' }]));
  });

  const filter = () => comments.find.mock.calls[0][0];

  it('GEN-10 hides hidden comments from guests', async () => {
    await service.findForPost(String(POST), page);
    expect(filter()).toEqual({ postId: POST, hidden: false });
  });

  it('GEN-10 shows a viewer their own hidden comments', async () => {
    const viewer = { id: String(AUTHOR), role: Role.User } as never;
    await service.findForPost(String(POST), page, viewer);
    expect(filter()).toEqual({
      postId: POST,
      $or: [{ hidden: false }, { authorId: AUTHOR }],
    });
  });

  it('GEN-10 shows an admin every comment', async () => {
    const viewer = { id: String(AUTHOR), role: Role.Admin } as never;
    await service.findForPost(String(POST), page, viewer);
    expect(filter()).toEqual({ postId: POST });
  });

  it("ACC-12 shows a deactivated user's comment as Deleted user", async () => {
    users.find.mockReturnValue(
      chain([{ _id: AUTHOR, firstName: 'Ada', lastName: 'L', status: 'deactivated' }]),
    );
    const { data } = await service.findForPost(String(POST), page);
    expect(data[0].author).toEqual({ id: null, firstName: 'Deleted', lastName: 'user' });
  });

  // Added by Mohamed Hesham: GEN-05
  it('GEN-05 answers with data and meta', async () => {
    const result = await service.findForPost(String(POST), page);
    expect(result.data).toHaveLength(1);
    expect(result.meta).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
  });

  it("ACC-12 does not reach the comments of a deactivated user's post", async () => {
    users.exists.mockResolvedValueOnce({ _id: AUTHOR });
    await expect(service.findForPost(String(POST), page)).rejects.toThrow('Post not found');
    expect(comments.find).not.toHaveBeenCalled();
  });
});
