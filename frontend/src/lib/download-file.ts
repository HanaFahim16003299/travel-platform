// Downloads a file from the backend (ITN-28 itinerary PDF): Hana Fahim
import { ApiError, type ApiErrorBody } from '@/lib/api';

// The file name the server suggests in Content-Disposition, or the fallback.
export function fileNameFromHeader(header: string | null, fallback: string): string {
  const match = header?.match(/filename="?([^";]+)"?/i);
  return match?.[1] ? match[1].trim() : fallback;
}

// Fetches `path` (starting with /api) with the login cookie and makes the browser save it.
// A failed request throws an ApiError, so useAction can send a logged-out user to the login page.
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const res = await fetch(path, { credentials: 'include' });
  if (!res.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = await res.json();
    } catch {}
    throw new ApiError(res.status, body);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileNameFromHeader(res.headers.get('Content-Disposition'), fallbackName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
