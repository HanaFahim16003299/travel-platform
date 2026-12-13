// Coloured label for a hotel booking status: Joumana Hozayen (HT2)
import type { HotelBookingStatus } from '@/types/hotel-booking';

const colours: Record<HotelBookingStatus, string> = {
  'Pending Payment': 'bg-yellow-100 text-yellow-800',
  Confirmed: 'bg-primary-100 text-primary-700',
  Completed: 'bg-gray-100 text-gray-700',
  Cancelled: 'bg-red-50 text-danger-700',
  Expired: 'bg-red-50 text-danger-700',
};

export function BookingStatusBadge({ status }: { status: HotelBookingStatus }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${colours[status] ?? 'bg-gray-100'}`}>
      {status}
    </span>
  );
}
