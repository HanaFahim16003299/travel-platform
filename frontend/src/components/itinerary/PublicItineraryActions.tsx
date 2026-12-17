'use client';
// Buttons on a public itinerary page: Habiba Karim (IT3)
//
// The public page is cached for everyone (ISR), so it cannot know who is looking.
// This client component asks the session and shows the right buttons:
//   guest            -> "log in" links
//   traveller        -> copy + report (the backend lets only travellers copy)
//   admin            -> report + hide directly (GEN-10)
//   moderator        -> report only
//   the author       -> nothing (you cannot copy or report your own itinerary)
import Link from 'next/link';
import { AdminHideButton } from '@/components/admin/AdminHideButton';
import { CloneItineraryButton } from '@/components/itinerary/CloneItineraryButton';
import { ReportItineraryButton } from '@/components/itinerary/ReportItineraryButton';
import { useAuth } from '@/components/auth/AuthProvider';

interface PublicItineraryActionsProps {
  itineraryId: string;
  startDate: string;
  ownerId: string;
}

const linkClasses =
  'inline-flex h-10 items-center justify-center rounded-card border border-gray-300 bg-white px-4 font-medium text-gray-700 hover:bg-gray-100 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

export function PublicItineraryActions({ itineraryId, startDate, ownerId }: PublicItineraryActionsProps) {
  const { user, loading } = useAuth();

  // Reserve the space while we find out, so the page does not jump.
  if (loading) return <div className="h-10" aria-hidden="true" />;

  if (!user) {
    const login = `/login?next=${encodeURIComponent(`/itineraries/public/${itineraryId}`)}`;
    return (
      <div className="flex flex-wrap gap-2">
        <Link href={login} className={linkClasses}>
          Log in to copy this itinerary
        </Link>
        <Link href={login} className="inline-flex h-10 items-center px-3 text-sm text-primary-600 hover:underline">
          Log in to report
        </Link>
      </div>
    );
  }

  if (user._id === ownerId) {
    return <p className="text-sm text-muted-500">This is your itinerary.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {user.role === 'user' && <CloneItineraryButton itineraryId={itineraryId} startDate={startDate} />}
      <ReportItineraryButton itineraryId={itineraryId} />
      <AdminHideButton type="itinerary" id={itineraryId} />
    </div>
  );
}
