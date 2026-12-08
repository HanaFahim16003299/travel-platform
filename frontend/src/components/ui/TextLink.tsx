// TextLink component: Mohamed Hesham
import Link from 'next/link';
import type { ComponentProps } from 'react';

const baseClasses =
  'font-medium text-primary-700 hover:underline ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// A thin wrapper on next/link with the link style used inside page content.
export function TextLink({ className = '', ...rest }: ComponentProps<typeof Link>) {
  return <Link className={`${baseClasses} ${className}`} {...rest} />;
}
