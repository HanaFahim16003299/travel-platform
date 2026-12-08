'use client';
// Error page: Mohamed Hesham
import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

interface ErrorPageProps {
  error: Error & { digest?: string };
  // In this Next.js version retry() re-fetches the segment and re-renders it.
  // The older reset() only clears the error state, which cannot fix a failed server request.
  retry: () => void;
}

// Error boundaries must be client components.
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    // Log for developers only; error.message is never shown to the user.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-500">We could not load this page. Please try again in a moment.</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
