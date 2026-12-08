// EmptyState component: Mohamed Hesham
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  message: string;
  // An optional action, such as a link back to the first page.
  children?: ReactNode;
}

export function EmptyState({ title, message, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-gray-300 px-4 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="max-w-md text-muted-500">{message}</p>
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}
