// Author metadata helper: Mohamed Hesham
import type { Metadata } from 'next';
import { getAuthorPage } from '@/lib/blog';
import { getAuthorName } from '@/lib/author-name';
import { orNotFound } from '@/lib/or-not-found';

// Shared by both author routes. The call matches the one AuthorView makes, so Next
// reuses the response instead of asking the backend twice.
export async function getAuthorMetadata(id: string, page: number): Promise<Metadata> {
  const { author } = await orNotFound(getAuthorPage(id, page));
  const name = getAuthorName(author);
  return {
    title: name,
    description: `Posts and public itineraries by ${name}.`,
  };
}
