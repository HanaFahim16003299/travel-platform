// Header component: Mohamed Hesham
// Changed by Habiba Karim (F3): new optional `userMenu` slot, filled by SessionHeader with the real session.
import type { ReactNode } from 'react';
import Link from 'next/link';
import { getNavItems } from '@/lib/navigation';
import type { UserRole } from '@/lib/navigation';
import { MobileMenu } from '@/components/layout/MobileMenu';

interface HeaderProps {
  // The logged-in user's role, or null for a guest.
  role?: UserRole | null;
  // Account area (log in / sign up, or the user's name and log out). Falls back to guest links.
  userMenu?: ReactNode;
}

const linkClasses =
  'whitespace-nowrap rounded-card px-3 py-2 font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 ' +
  'focus-visible:outline-2 focus-visible:outline-primary-600';

export function Header({ role = null, userMenu }: HeaderProps) {
  const items = getNavItems(role);

  return (
    // sticky + z-40 keeps the header on top of the page but below the toasts (z-50).
    // Sticky also makes the header the positioning parent for the mobile dropdown.
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="rounded-card text-lg font-bold text-primary-700 md:text-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
        >
          Travel Platform
        </Link>

        {/* Desktop navigation: hidden below the md breakpoint. */}
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClasses}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {userMenu ??
            (role === null && (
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
            ))}
          <MobileMenu items={items} />
        </div>
      </div>
    </header>
  );
}
