// VisibilityBadge component: Hana Fahim
import type { Visibility } from '@/types/itinerary';

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const isPublic = visibility === 'public';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isPublic ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-700'
      }`}
    >
      {isPublic ? 'Public' : 'Private'}
    </span>
  );
}
