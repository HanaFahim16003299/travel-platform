'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '@/lib/api';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';

interface SessionUser {
  _id?: string;
  id?: string;
  email: string;
  role: string;
}

const adminLinks = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/accounts', label: 'Accounts' },
  { href: '/admin/moderators/new', label: 'Create Moderator' },
  { href: '/admin/providers', label: 'Providers' },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/audit-logs', label: 'Audit logs' },
  { href: '/admin/providers/new', label: 'Create Hotel / Airline' },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<'loading' | 'authorized' | 'unauthorized'>('loading');

  useEffect(() => {
    let active = true;
    api<{ user?: SessionUser } & Partial<SessionUser>>('/auth/me')
      .then((res) => {
        const user = res.user ?? res;
        if (!active) return;
        setStatus(user?.role === 'admin' ? 'authorized' : 'unauthorized');
      })
      .catch(() => {
        if (active) setStatus('unauthorized');
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'loading') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <LoadingState label="Checking admin access..." />
      </div>
    );
  }

  if (status === 'unauthorized') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <ErrorState
          title="Admin access required"
          message="You must be signed in with an administrator account to view this page."
        />
        <div className="mt-4 text-center">
          <Link href="/login" className="text-sm font-medium text-primary-600 hover:underline">
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-muted-500">
            Manage platform accounts, moderators, hotels, and airlines.
          </p>
        </div>

        <nav aria-label="Admin navigation" className="flex flex-wrap gap-2">
          {adminLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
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
