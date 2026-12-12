import Link from 'next/link';

const sections = [
  { href: '/moderator/hotel/profile', title: 'Hotel profile', text: 'Edit details, photos, check-in times and cancellation policy.' },
  { href: '/moderator/hotel/rooms', title: 'Rooms', text: 'Add, edit, deactivate rooms and manage their dates.' },
  { href: '/moderator/hotel/status', title: 'Room status', text: 'See which nights are available, booked or blocked.' },
  { href: '/moderator/hotel/reservations', title: 'Reservations', text: 'View the bookings made at your hotel.' },
];

export default function HotelModeratorOverviewPage() {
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