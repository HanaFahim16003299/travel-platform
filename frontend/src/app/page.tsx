// Home page: Mohamed Hesham
import Link from 'next/link';

// Same look as the Button component. A Button inside a Link is invalid HTML,
// so the call-to-action links carry the classes themselves.
const linkBaseClasses =
  'inline-flex h-12 items-center justify-center rounded-card px-6 text-lg font-medium transition-colors ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';
const primaryLinkClasses = `${linkBaseClasses} bg-primary-600 text-white hover:bg-primary-700`;
const outlineLinkClasses = `${linkBaseClasses} border border-primary-600 text-primary-600 hover:bg-primary-50`;

const features = [
  {
    title: 'Hotels',
    description: 'Compare places to stay and book the one that fits your trip.',
    href: '/hotels',
  },
  {
    title: 'Flights',
    description: 'Search flights between cities and find a time that works for you.',
    href: '/flights',
  },
  {
    title: 'Itineraries',
    description: 'Plan your days, keep everything in one place and share it with friends.',
    href: '/itineraries',
  },
];

// The root layout already renders <main>, so this page uses sections only.
export default function HomePage() {
  return (
    <>
      <section className="bg-primary-50">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-16 text-center sm:py-24">
          <h1 className="text-4xl font-bold sm:text-5xl">Plan your trip, book it, share it</h1>
          <p className="max-w-2xl text-lg text-muted-500">
            Find hotels and flights, then build an itinerary you can share with the people you travel with.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/hotels" className={primaryLinkClasses}>
              Find a hotel
            </Link>
            <Link href="/flights" className={outlineLinkClasses}>
              Search flights
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="features-heading">
        <h2 id="features-heading" className="sr-only">
          What you can do
        </h2>
        {/* One column on mobile, three columns from the md breakpoint up. */}
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <li key={feature.title}>
              <Link
                href={feature.href}
                className="block h-full rounded-card border border-gray-200 p-6 transition-colors hover:border-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                <h3 className="text-xl font-semibold text-primary-700">{feature.title}</h3>
                <p className="mt-2 text-muted-500">{feature.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
