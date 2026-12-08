// Blog API calls: Mohamed Hesham
import { api, type Paginated } from '@/lib/api';
import type { AuthorPage, BlogComment, Post, PostSummary } from '@/types/blog';

export const PAGE_SIZE = 10;
// The backend answers 400 above these lengths, so callers clip user input first.
export const MAX_KEYWORD_LENGTH = 100;
export const MAX_TAG_LENGTH = 30;

// Builds "?a=1&b=2" and leaves out empty values.
function toQuery(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export function getPosts({ page, keyword, tag }: { page: number; keyword?: string; tag?: string }) {
  return api<Paginated<PostSummary>>(`/posts${toQuery({ page, limit: PAGE_SIZE, keyword, tag })}`);
}

export function getPostsByTag(tag: string, page: number) {
  return api<Paginated<PostSummary>>(
    `/tags/${encodeURIComponent(tag)}/posts${toQuery({ page, limit: PAGE_SIZE })}`,
  );
}

export function getPost(id: string) {
  return api<Post>(`/posts/${encodeURIComponent(id)}`);
}

export function getComments(postId: string, page: number) {
  return api<Paginated<BlogComment>>(
    `/posts/${encodeURIComponent(postId)}/comments${toQuery({ page, limit: PAGE_SIZE })}`,
  );
}

export function getAuthorPage(id: string, page: number) {
  return api<AuthorPage>(`/authors/${encodeURIComponent(id)}${toQuery({ page, limit: PAGE_SIZE })}`);
}
