import Link from 'next/link';

const sections = [
  {
    href: '/moderator/airline/profile',
    title: 'Airline profile',
    text: 'Edit your airline details, logo, baggage policy and cancellation policy.',
  },
  {
    href: '/moderator/airline/flights',
    title: 'Flights',
    text: 'Create, edit and cancel flights; manage cabins and see each flight’s bookings.',
  },
];

export default function AirlineModeratorOverviewPage() {
  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900">Overview</h2>
      <p className="mt-1 text-sm text-muted-500">Choose what you want to manage.</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="rounded-card border border-gray-200 bg-white p-4 transition-colors hover:border-primary-300 hover:bg-primary-50"
          >
            <h3 className="font-semibold text-gray-900">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-500">{s.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}