// Not found page: Mohamed Hesham
import Link from 'next/link';

// Shown for unknown URLs and whenever a page calls notFound().
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="text-5xl font-bold text-primary-600">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-500">The page you are looking for does not exist or has been moved.</p>
      <Link
        href="/"
        className="inline-flex h-10 items-center justify-center rounded-card bg-primary-600 px-4 font-medium text-white transition-colors hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
      >
        Back to home
      </Link>
    </div>
  );
}
