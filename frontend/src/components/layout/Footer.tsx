// Footer component: Mohamed Hesham
import Link from 'next/link';

const linkClasses =
  'rounded-card hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-600';

export function Footer() {
  // Footer is a server component, so the year is computed when the page is rendered.
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-sm text-muted-500 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p>&copy; {year} Travel Platform</p>
          <p>Find your hotel, book your flight, plan your trip.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex gap-4">
            <li>
              <Link href="/hotels" className={linkClasses}>
                Hotels
              </Link>
            </li>
            <li>
              <Link href="/flights" className={linkClasses}>
                Flights
              </Link>
            </li>
            <li>
              <Link href="/blog" className={linkClasses}>
                Blog
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
