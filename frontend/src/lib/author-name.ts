// Author name helper: Mohamed Hesham
import type { PostAuthor } from '@/types/blog';

export function getAuthorName(author: PostAuthor | null | undefined): string {
  const name = [author?.firstName, author?.lastName].filter(Boolean).join(' ').trim();
  return name || 'Unknown author';
}
