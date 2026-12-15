import Link from 'next/link';

const cards = [
  {
    title: 'Manage Accounts',
    description: 'Search users and moderators, suspend or reactivate accounts, and reset passwords.',
    href: '/admin/accounts',
    action: 'Open Accounts',
  },
  {
    title: 'Create Moderator',
    description: 'Create a hotel or airline moderator account linked to an existing provider.',
    href: '/admin/moderators/new',
    action: 'Create Moderator',
  },
  {
    title: 'Manage Providers',
    description: 'View all hotels and airlines and deactivate or reactivate listings.',
    href: '/admin/providers',
    action: 'Open Providers',
  },
  {
    title: 'Create Hotel or Airline',
    description: 'Add a new hotel or airline profile to the platform (HTL-01 / FLT-01).',
    href: '/admin/providers/new',
    action: 'Create Provider',
  },
  {
    title: 'Manage Bookings',
    description: 'View and filter all flight and hotel bookings.',
    href: '/admin/bookings',
    action: 'Open Bookings',
  },
  {
    title: 'Review Content Reports',
    description: 'Review reported posts, comments, reviews, and itineraries.',
    href: '/admin/reports',
    action: 'Open Reports',
  },
  {
    title: 'Audit Logs',
    description: 'View and filter administrative actions.',
    href: '/admin/audit-logs',
    action: 'Open Audit Logs',
  },
];

export default function AdminOverviewPage() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map((card) => (
        <div
          key={card.href}
          className="flex flex-col justify-between rounded-card border border-gray-200 bg-white p-6"
        >
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{card.title}</h2>
            <p className="mt-1 text-sm text-muted-500">{card.description}</p>
          </div>
          <div className="mt-4">
            <Link
              href={card.href}
              className="inline-flex items-center rounded-card bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
            >
              {card.action}
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
