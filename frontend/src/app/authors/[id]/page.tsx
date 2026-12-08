// Author page: Mohamed Hesham
import type { Metadata } from 'next';
import { AuthorView } from '@/components/blog/AuthorView';
import { getAuthorMetadata } from '@/lib/author-metadata';

// ISR, 60 s. Pages after the first live under /authors/[id]/page/[page].
export const revalidate = 60;

// Built on first visit, so the build needs no backend.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<'/authors/[id]'>): Promise<Metadata> {
  return getAuthorMetadata((await params).id, 1);
}

export default async function AuthorPage({ params }: PageProps<'/authors/[id]'>) {
  return <AuthorView id={(await params).id} page={1} />;
}
