// Author page, later pages: Mohamed Hesham
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AuthorView } from '@/components/blog/AuthorView';
import { getAuthorMetadata } from '@/lib/author-metadata';
import { parsePositiveInteger } from '@/lib/search-params';

export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<'/authors/[id]/page/[page]'>): Promise<Metadata> {
  const { id, page } = await params;
  const pageNumber = parsePositiveInteger(page);
  if (!pageNumber) return { title: 'Page not found' };
  return getAuthorMetadata(id, pageNumber);
}

export default async function AuthorPagedPage({ params }: PageProps<'/authors/[id]/page/[page]'>) {
  const { id, page } = await params;
  const pageNumber = parsePositiveInteger(page);
  // /authors/x/page/abc and /authors/x/page/0 are not pages.
  if (!pageNumber) notFound();
  return <AuthorView id={id} page={pageNumber} />;
}
