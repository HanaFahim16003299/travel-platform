// Not found helper: Mohamed Hesham
import { notFound } from 'next/navigation';
import { ApiError } from '@/lib/api';

// Server only. A malformed id (400) or a missing record (404) shows the 404 page;
// every other failure goes on to the error page. Kept apart from blog.ts so client
// code that imports the API calls does not pull in next/navigation helpers.
export async function orNotFound<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) notFound();
    throw error;
  }
}
