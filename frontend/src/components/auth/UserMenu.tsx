'use client';
// Header account area: Habiba Karim (F3). Replaces the TODO(F3) guest links in the Header.
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/auth/AuthProvider';

const linkClasses =
  'whitespace-nowrap rounded-card px-3 py-2 font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 ' +
  'focus-visible:outline-2 focus-visible:outline-primary-600';

export function UserMenu() {
  const { user, loading, logout } = useAuth();

  // Reserve the space while we find out, so the header does not jump.
  if (loading) return <div className="h-10 w-24" aria-hidden="true" />;

  if (!user) {
    return (
      <>
        <Link href="/login" className={linkClasses}>
          Log in
        </Link>
        <Link
          href="/register"
          className="whitespace-nowrap rounded-card bg-primary-600 px-3 py-2 font-medium text-white hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          Sign up
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/profile" className={`${linkClasses} max-w-40 truncate`} title={user.email}>
        {user.firstName}
      </Link>
      <Button variant="secondary" size="small" onClick={() => void logout()}>
        Log out
      </Button>
    </>
  );
}
