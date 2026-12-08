'use client';
// MobileMenu component: Mohamed Hesham
import { useState } from 'react';
import Link from 'next/link';
import type { NavItem } from '@/lib/navigation';

interface MobileMenuProps {
  items: NavItem[];
}

const MENU_ID = 'mobile-menu';

export function MobileMenu({ items }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    // Only shown below the md breakpoint; the desktop nav takes over from md up.
    <div className="md:hidden">
      <button
        type="button"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        aria-controls={MENU_ID}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-card text-gray-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        {/* Hamburger icon, or an X while the menu is open. Decorative, so hidden from screen readers. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          {isOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>

      {isOpen && (
        <nav
          id={MENU_ID}
          aria-label="Mobile"
          className="absolute inset-x-0 top-full border-b border-gray-200 bg-white shadow-md"
        >
          <ul className="flex flex-col p-2">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  // Close the menu after navigating, otherwise it stays open over the new page.
                  onClick={() => setIsOpen(false)}
                  className="block rounded-card px-3 py-2 font-medium text-gray-700 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-600"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
