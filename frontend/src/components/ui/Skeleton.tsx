// Skeleton component: Mohamed Hesham
interface SkeletonProps {
  className?: string;
}

// A grey pulsing placeholder shown while content loads.
// Give it a size with className, e.g. "h-4 w-32".
export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse rounded-card bg-gray-200 ${className}`} aria-hidden="true" />;
}
