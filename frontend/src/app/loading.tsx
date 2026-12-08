// Loading page: Mohamed Hesham
import { Spinner } from '@/components/ui/Spinner';

// Shown while a page streams in. The Spinner is hidden from screen readers,
// so the sr-only text gives them the same message.
export default function Loading() {
  return (
    <div role="status" className="flex items-center justify-center gap-3 px-4 py-24 text-primary-600">
      <Spinner className="h-8 w-8" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
