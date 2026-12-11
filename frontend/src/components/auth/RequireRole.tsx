'use client';
// Route guard for private pages: Habiba Karim (F3)
//
// Wrap a page's content to make it private:
//   <RequireRole>...</RequireRole>                       any logged-in user
//   <RequireRole roles={['admin']}>...</RequireRole>     only these roles
//
// This only decides what the SCREEN shows. The backend still checks the role and the
// owner on every request, so hiding a page here is never the real protection.
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { UserRole } from '@/lib/navigation';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/components/auth/AuthProvider';

interface RequireRoleProps {
  roles?: UserRole[];
  children: ReactNode;
}

export function RequireRole({ roles, children }: RequireRoleProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, router, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" aria-live="polite">
        <Spinner />
      </div>
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <section className="mx-auto w-full max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">You do not have access to this page</h1>
        <p className="mt-2 text-muted-500">Your account type cannot open this page.</p>
        <Link href="/" className="mt-6 inline-block font-medium text-primary-600 hover:underline">
          Back to the home page
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}
