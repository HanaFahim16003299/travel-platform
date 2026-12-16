'use client';
// Airline moderator dashboard shell: Hana Tarek (Milestone 2, MA, task 80)
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { RequireRole } from '@/components/auth/RequireRole';
import { useAuth } from '@/components/auth/AuthProvider';
import { ErrorState } from '@/components/ui/StateViews';

const airlineLinks = [
  { href: '/moderator/airline', label: 'Overview' },
  { href: '/moderator/airline/profile', label: 'Airline profile' },
  { href: '/moderator/airline/flights', label: 'Flights' },
];

export function AirlineModeratorShell({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={['airline_moderator']}>
      <AirlineShellContent>{children}</AirlineShellContent>
    </RequireRole>
  );
}

function AirlineShellContent({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const airlineId = user?.assignedProvider?.providerId;

  if (!airlineId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState
          title="No airline assigned"
          message="Your account is not linked to an airline yet. Please contact an administrator."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Airline Dashboard</h1>
          <p className="text-sm text-muted-500">Manage your airline profile, policies, flights, cabins, and bookings.</p>
        </div>

        <nav aria-label="Airline moderator navigation" className="flex flex-wrap gap-2">
          {airlineLinks.map((link) => {
            // "Flights" stays highlighted on a flight's own page too.
            const active =
              link.href === '/moderator/airline' ? pathname === link.href : pathname.startsWith(link.href);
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