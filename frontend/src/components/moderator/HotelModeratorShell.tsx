'use client';
// Hotel moderator dashboard shell: Hana Tarek (Milestone 2, MH)
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { RequireRole } from '@/components/auth/RequireRole';
import { useAuth } from '@/components/auth/AuthProvider';
import { ErrorState } from '@/components/ui/StateViews';

const hotelLinks = [
  { href: '/moderator/hotel', label: 'Overview' },
  { href: '/moderator/hotel/profile', label: 'Hotel profile' },
  { href: '/moderator/hotel/rooms', label: 'Rooms' },
  { href: '/moderator/hotel/status', label: 'Room status' },
  { href: '/moderator/hotel/reservations', label: 'Reservations' },
];
export function HotelModeratorShell({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={['hotel_moderator']}>
      <HotelShellContent>{children}</HotelShellContent>
    </RequireRole>
  );
}

function HotelShellContent({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const hotelId = user?.assignedProvider?.providerId;

  if (!hotelId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState
          title="No hotel assigned"
          message="Your account is not linked to a hotel yet. Please contact an administrator."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hotel Dashboard</h1>
          <p className="text-sm text-muted-500">
            Manage your hotel profile, rooms, availability, and reservations.
          </p>
        </div>

        <nav aria-label="Hotel moderator navigation" className="flex flex-wrap gap-2">
          {hotelLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-card px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-primary-600 text-white'
                    : 'border border-gray-200 bg-white text-gray-700 hover:bg-primary-50 hover:text-primary-700'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {children}
    </div>
  );
}