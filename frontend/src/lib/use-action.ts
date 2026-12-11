'use client';
// Runs a request from a button or a form: Hana Fahim
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/itinerary-format';
import { useToast } from '@/components/ui/Toast';

interface RunOptions {
  // Shown as a success toast.
  success?: string;
  // Show the error here (for example inside a form) instead of as an error toast.
  onError?: (message: string) => void;
  // Re-fetch the server components of the page afterwards. Default true.
  refresh?: boolean;
}

// run() resolves to true when the request worked. A 401 (the session ended) sends the user
// to the login page and back to this page.
export function useAction() {
  const router = useRouter();
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (request: () => Promise<unknown>, options: RunOptions = {}): Promise<boolean> => {
      setPending(true);
      try {
        await request();
        if (options.success) showToast(options.success, 'success');
        if (options.refresh !== false) router.refresh();
        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        } else if (options.onError) {
          options.onError(errorMessage(error));
        } else {
          showToast(errorMessage(error), 'error');
        }
        return false;
      } finally {
        setPending(false);
      }
    },
    [router, showToast],
  );

  return { run, pending };
}
