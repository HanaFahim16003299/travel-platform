// Blog actions for a logged-in user (BLG-01, BLG-03 to BLG-07, BLG-10, GEN-09): Joumana Hozayen (BL2)
// They run in the browser, so the session cookie is sent automatically.
import { api, type Paginated } from '@/lib/api';
import { uploadImageFile } from '@/components/shared/ImageUploader';
import type { BlogComment, Post } from '@/types/blog';

// The backend answers 400 above these limits (BLOG_LIMITS in the backend).
export const MAX_COMMENT_LENGTH = 500;
export const MAX_REPORT_REASON_LENGTH = 500;
export const MAX_TITLE_LENGTH = 100;
export const MAX_BODY_LENGTH = 10000;
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;

export type PostStatus = 'draft' | 'published';

// One row of GET /posts/mine.
export interface MyPostSummary {
  _id: string;
  title: string;
  status: PostStatus;
  hidden: boolean;
  createdAt: string;
  likeCount: number;
  commentCount: number;
}

export interface PostInput {
  title: string;
  body: string;
  tags: string[];
  status: PostStatus;
}

// What POST and DELETE /posts/:id/like return.
export interface LikeResult {
  liked: boolean;
  likeCount: number;
}

const enc = encodeURIComponent;

// ---------- Posts ----------

// The post page is cached for everyone (ISR), so it cannot know if *this* user liked it.
// Asking again from the browser sends the cookie, and the answer has the right likedByMe.
export function getPostForViewer(postId: string) {
  return api<Post>(`/posts/${enc(postId)}`, { cache: 'no-store' });
}

export function createPost(input: PostInput) {
  return api<Post>('/posts', { method: 'POST', json: input });
}

export function updatePost(postId: string, input: PostInput) {
  return api<Post>(`/posts/${enc(postId)}`, { method: 'PATCH', json: input });
}

export function deletePost(postId: string) {
  return api<unknown>(`/posts/${enc(postId)}`, { method: 'DELETE' });
}

export function uploadPostImage(postId: string, file: File) {
  return uploadImageFile(`/posts/${enc(postId)}/images`, file);
}

export function deletePostImage(postId: string, imageId: string) {
  return api<unknown>(`/posts/${enc(postId)}/images/${enc(imageId)}`, { method: 'DELETE' });
}

// ---------- Likes ----------

export function likePost(postId: string) {
  return api<LikeResult>(`/posts/${enc(postId)}/like`, { method: 'POST' });
}

export function unlikePost(postId: string) {
  return api<LikeResult>(`/posts/${enc(postId)}/like`, { method: 'DELETE' });
}

// ---------- Comments ----------

export function addComment(postId: string, content: string) {
  return api<BlogComment>(`/posts/${enc(postId)}/comments`, { method: 'POST', json: { content } });
}

export function editComment(commentId: string, content: string) {
  return api<BlogComment>(`/comments/${enc(commentId)}`, { method: 'PATCH', json: { content } });
}

export function deleteComment(commentId: string) {
  return api<unknown>(`/comments/${enc(commentId)}`, { method: 'DELETE' });
}

// ---------- Reports (GEN-09) ----------

export type ReportTarget = 'posts' | 'comments' | 'reviews';

export function reportContent(target: ReportTarget, id: string, reason: string) {
  return api<unknown>(`/${target}/${enc(id)}/report`, { method: 'POST', json: { reason } });
}

// Turns "Paris, food , paris" into ["paris", "food"] (the backend lower-cases tags too).
export function parseTags(text: string): string[] {
  const tags = text
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(tags)];
}

export type { Paginated };
