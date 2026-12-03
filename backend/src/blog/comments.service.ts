import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isValidObjectId } from 'mongoose';
import type { AuthUser } from '../auth/decorators.js';
import { Role } from '../common/enums/index.js';
import { User } from '../users/schemas/user.schema.js';
import { Post, PostDocument } from './schemas/post.schema.js';
import { Comment, CommentDocument } from './schemas/comment.schema.js';
import { PostStatus } from './blog.constants.js';
// Added by Mohamed Hesham: ACC-12
import { assertPostAuthorActive } from './post-author.js';
import { DELETED_USER, isDeactivated } from '../common/utils/deleted-user.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { ListCommentsQueryDto } from './dto/list-comments-query.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';

function paginationMeta(total: number, page: number, limit: number) {
  return { total, page, limit, totalPages: Math.ceil(total / limit) };
}

@Injectable()
export class CommentsService {
  constructor(
    @InjectModel(Comment.name) private readonly comments: Model<CommentDocument>,
    @InjectModel(Post.name) private readonly posts: Model<PostDocument>,
    @InjectModel(User.name) private readonly users: Model<User>,
  ) {}

  // BLG-05
  async create(userId: string, postId: string, dto: CreateCommentDto) {
    const postObjectId = this.validateId(postId, 'post');
    await this.findPublicPost(postObjectId);

    const comment = await this.comments.create({
      postId: postObjectId,
      authorId: new Types.ObjectId(userId),
      content: dto.content,
    });
    const result = await this.posts.updateOne(
      { _id: postObjectId, status: PostStatus.Published, hidden: false },
      { $inc: { commentCount: 1 } },
    );
    if (result.matchedCount === 0) {
      await comment.deleteOne();
      throw new NotFoundException('Post not found');
    }
    return comment;
  }

  // BLG-05
  async findForPost(postId: string, query: ListCommentsQueryDto, viewer?: AuthUser) {
    const postObjectId = this.validateId(postId, 'post');
    // Changed by Mohamed Hesham: ACC-12
    await this.findPublicPost(postObjectId, viewer);

    // Changed by Mohamed Hesham: GEN-10
    const filter = { postId: postObjectId, ...this.visibleTo(viewer) };
    const skip = (query.page - 1) * query.limit;
    const [comments, total] = await Promise.all([
      this.comments
        .find(filter)
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(query.limit)
        .lean()
        .exec(),
      this.comments.countDocuments(filter),
    ]);

    const authorIds = [...new Set(comments.map((comment) => String(comment.authorId)))];
    const authors = await this.users
      .find({ _id: { $in: authorIds } })
      // Changed by Mohamed Hesham: ACC-12
      .select('firstName lastName status')
      .lean()
      .exec();
    const authorsById = new Map(authors.map((author) => [String(author._id), author]));

    const items = comments.map((comment) => {
      const author = authorsById.get(String(comment.authorId));
      return {
        _id: comment._id,
        content: comment.content,
        // Added by Mohamed Hesham: GEN-10 - true only for the comment's author and admins.
        hidden: comment.hidden,
        // Changed by Mohamed Hesham: ACC-12
        author: author ? this.publicAuthor(author) : null,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
      };
    });
    return { items, ...paginationMeta(total, query.page, query.limit) };
  }

  // GEN-10
  async findOne(id: string, viewer?: AuthUser) {
    const commentId = this.validateId(id, 'comment');
    const comment = await this.comments.findById(commentId).lean().exec();
    if (!comment) throw new NotFoundException('Comment not found');

    const post = await this.posts
      .findById(comment.postId)
      .select('authorId status hidden')
      .lean()
      .exec();
    const isPublic =
      !comment.hidden &&
      post?.status === PostStatus.Published &&
      post.hidden === false;
    const isCommentAuthor = viewer?.id === String(comment.authorId);
    const isAdmin = viewer?.role === Role.Admin;
    // Added by Mohamed Hesham: ACC-12
    if (post && !isAdmin) await assertPostAuthorActive(this.users, post.authorId);
    if (!isPublic && !isCommentAuthor && !isAdmin)
      throw new NotFoundException('Comment not found');

    return {
      _id: comment._id,
      postId: comment.postId,
      authorId: comment.authorId,
      content: comment.content,
      hidden: comment.hidden,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }

  // BLG-07
  async update(userId: string, id: string, dto: UpdateCommentDto) {
    const comment = await this.findOwnedComment(userId, id);
    comment.content = dto.content;
    await comment.save();
    return comment;
  }

  // BLG-07
  async remove(userId: string, id: string) {
    const comment = await this.findOwnedComment(userId, id);
    const result = await comment.deleteOne();
    if (result.deletedCount === 0) throw new NotFoundException('Comment not found');

    await this.posts.updateOne(
      { _id: comment.postId, commentCount: { $gt: 0 } },
      { $inc: { commentCount: -1 } },
    );
    return { message: 'Comment deleted' };
  }

  // Added by Mohamed Hesham: GEN-10 - hidden comments: their author and admins only.
  private visibleTo(viewer?: AuthUser) {
    if (viewer?.role === Role.Admin) return {};
    if (!viewer) return { hidden: false };
    return { $or: [{ hidden: false }, { authorId: new Types.ObjectId(viewer.id) }] };
  }

  // Changed by Mohamed Hesham: ACC-12 - an admin may still read a deactivated user's post.
  private async findPublicPost(postId: Types.ObjectId, viewer?: AuthUser) {
    const post = await this.posts
      .findOne({ _id: postId, status: PostStatus.Published, hidden: false })
      .select('_id authorId')
      .lean()
      .exec();
    if (!post) throw new NotFoundException('Post not found');
    if (viewer?.role !== Role.Admin)
      await assertPostAuthorActive(this.users, post.authorId);
    return post;
  }

  // Added by Mohamed Hesham: ACC-12
  private publicAuthor(author: {
    _id: unknown;
    firstName: string;
    lastName: string;
    status?: string;
  }) {
    if (isDeactivated(author)) return { id: null, ...DELETED_USER };
    return { id: String(author._id), firstName: author.firstName, lastName: author.lastName };
  }

  private async findOwnedComment(userId: string, id: string) {
    const commentId = this.validateId(id, 'comment');
    const comment = await this.comments.findById(commentId);
    if (!comment) throw new NotFoundException('Comment not found');
    if (String(comment.authorId) !== userId)
      throw new ForbiddenException('You can only manage your own comments');
    return comment;
  }

  private validateId(id: string, resource: string) {
    if (!isValidObjectId(id)) throw new BadRequestException(`Invalid ${resource} id`);
    return new Types.ObjectId(id);
  }
}
