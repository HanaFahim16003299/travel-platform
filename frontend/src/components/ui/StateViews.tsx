import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';

export { EmptyState, Skeleton, Spinner };

interface LoadingStateProps {
  label?: string;
  rows?: number;
  variant?: 'spinner' | 'skeleton';
}

export function LoadingState({
  label = 'Loading...',
  rows = 3,
  variant = 'spinner',
}: LoadingStateProps) {
  if (variant === 'skeleton') {
    return (
      <div role="status" aria-label={label} className="space-y-3 py-4">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 rounded-card border border-gray-200 bg-white px-4 py-12 text-center"
    >
      <Spinner className="h-6 w-6 text-primary-600" />
      <p className="text-sm text-muted-500">{label}</p>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this data. Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-card border border-danger-600/30 bg-red-50 px-4 py-10 text-center"
    >
      <p className="text-lg font-semibold text-danger-700">{title}</p>
      <p className="max-w-md text-sm text-gray-700">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="small" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
