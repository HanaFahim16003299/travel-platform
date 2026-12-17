// Rows P1-P15, C1-C3 and L1. "P16" is the published post that row U6 asks for.
import { randomUUID } from 'node:crypto';
import { PostStatus } from '../../blog/blog.constants.js';
import { Comment } from '../../blog/schemas/comment.schema.js';
import { Like } from '../../blog/schemas/like.schema.js';
import { Post } from '../../blog/schemas/post.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';
import { storeImage } from '../seed-media.js';

interface PostRow {
  key: string;
  author: string;
  title: string;
  tags: string[];
  /** Days before D. */
  age: number;
  draft?: boolean;
  images?: string[];
  likes?: string[];
  comments?: [key: string, author: string, text: string][];
}

const FANS = ['U1', 'U2', 'U7', 'M1', 'M2', 'M3', 'M4'];
const SEARCH_AUTHORS = ['U2', 'U7', 'M1', 'M2', 'M3', 'M4'];

/** P4-P14: title, likes + comments. All scores differ, except the last two (P13 and P14). */
const SEARCH_SET: [topic: string, score: number][] = [
  ['temples at sunrise', 12],
  ['in two days', 11],
  ['on a budget', 10],
  ['by bicycle', 9],
  ['with children', 8],
  ['balloon ride', 7],
  ['street food', 6],
  ['museum guide', 5],
  ['West Bank walk', 4],
  ['evening market', 2],
  ['river cruise', 2],
];

const searchPosts = SEARCH_SET.map(([topic, score], i): PostRow => {
  const key = `P${i + 4}`;
  const likes = FANS.slice(0, score);
  return {
    key,
    author: SEARCH_AUTHORS[i % SEARCH_AUTHORS.length],
    title: `Luxor ${topic}`,
    tags: ['luxor'],
    age: 40 - i * 2,
    likes,
    comments: Array.from({ length: score - likes.length }, (_, n) => [`${key}-C${n + 1}`, FANS[n], `Helpful tip number ${n + 1}.`]),
  };
});

const POSTS: PostRow[] = [
  { key: 'P1', author: 'U1', title: 'My draft about Cairo cafes', tags: ['cairo', 'food'], age: 1, draft: true, images: ['trip-1.jpg'] },
  {
    key: 'P2',
    author: 'U1',
    title: 'A week along the Nile',
    tags: ['egypt', 'nile'],
    age: 5,
    images: ['trip-2.jpg', 'valid.png'],
    likes: ['U2'],
    comments: [
      ['C1', 'U2', 'Lovely photos, thank you!'],
      ['C2', 'U7', 'Buy cheap tickets from my website.'],
      ['C-U5', 'U5', 'Adding this to my list.'],
    ],
  },
  {
    key: 'P3',
    author: 'U2',
    title: 'Packing light for Paris',
    tags: ['paris'],
    age: 8,
    comments: [['C3', 'U7', 'This comment is for direct moderation.']],
  },
  ...searchPosts,
  { key: 'P15', author: 'U5', title: 'Weekend in Dubai', tags: ['dubai'], age: 12 },
  { key: 'P16', author: 'U6', title: 'Tokyo on foot', tags: ['tokyo'], age: 14 },
];

async function seedPost(ctx: SeedContext, post: PostRow) {
  const { key, author, title, tags, age, draft, images = [], likes = [], comments = [] } = post;
  const postId = seedId(key);
  await ctx.model(Post).create({
    _id: postId,
    authorId: seedId(author),
    title,
    body: `${title}. This is synthetic text written for testing. It describes the route, the costs and what to see.`,
    tags,
    images: images.map((file) => ({ id: randomUUID(), ...storeImage(file) })),
    status: draft ? PostStatus.Draft : PostStatus.Published,
    likeCount: likes.length,
    commentCount: comments.length,
    createdAt: ctx.day(-age),
  });
  await ctx.model(Like).insertMany(likes.map((user) => ({ userId: seedId(user), postId })));
  await ctx
    .model(Comment)
    .insertMany(comments.map(([id, user, content]) => ({ _id: seedId(id), postId, authorId: seedId(user), content })));
}

export async function seedBlog(ctx: SeedContext) {
  for (const post of POSTS) await seedPost(ctx, post);
}
