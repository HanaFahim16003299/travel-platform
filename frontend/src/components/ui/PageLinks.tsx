// PageLinks component: Mohamed Hesham
import Link from 'next/link';

interface PageLinksProps {
  page: number;
  totalPages: number;
  getHref: (page: number) => string;
}

const linkClasses =
  'inline-flex h-10 items-center justify-center rounded-card border border-gray-300 bg-white px-4 font-medium text-gray-700 ' +
  'transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// Previous / Next as real links, so it works in Server Components and without JavaScript.
// S1 (Youssef) may replace it with the shared pagination.
export function PageLinks({ page, totalPages, getHref }: PageLinksProps) {
  if (totalPages <= 1) return null;

  // A page past the end (?page=999) steps back to the last real page.
  const previousPage = Math.min(page - 1, totalPages);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      {previousPage >= 1 ? (
        <Link href={getHref(previousPage)} className={linkClasses}>
          Previous
        </Link>
      ) : (
        <span aria-hidden="true" className="h-10 w-24" />
      )}

      <p className="text-sm text-muted-500">
        Page {page} of {totalPages}
      </p>

      {page < totalPages ? (
        <Link href={getHref(page + 1)} className={linkClasses}>
          Next
        </Link>
      ) : (
        <span aria-hidden="true" className="h-10 w-24" />
      )}
    </nav>
  );
}
