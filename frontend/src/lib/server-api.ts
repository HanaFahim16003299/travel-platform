// Server-side API calls for private pages: Hana Fahim
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';

// Server only. Forwards the visitor's cookies, so the backend sees the logged-in user.
// A guest (401) is sent to the login page and back here afterwards. A malformed id (400),
// a missing record (404) or someone else's record (403) shows the 404 page.
export async function serverApi<T>(path: string, returnTo: string): Promise<T> {
  const cookie = (await cookies()).toString();
  try {
    return await api<T>(path, { headers: { cookie }, cache: 'no-store' });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
      if (error.status === 400 || error.status === 403 || error.status === 404) notFound();
    }
    throw error;
  }
}
