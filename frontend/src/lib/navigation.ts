// Navigation config: Mohamed Hesham

export type UserRole = 'user' | 'admin' | 'airline_moderator' | 'hotel_moderator';

export interface NavItem {
  label: string;
  href: string;
}

// Links everyone can see, including guests.
const publicItems: NavItem[] = [
  { label: 'Hotels', href: '/hotels' },
  { label: 'Flights', href: '/flights' },
  { label: 'Blog', href: '/blog' },
  { label: 'Trips', href: '/itineraries/public' },
];

// Extra links each role gets on top of the public ones.
// A lookup table is easier to read and extend than an if/else chain:
// to give a role a new link, add one line here.
const roleItems: Record<UserRole, NavItem[]> = {
  user: [
    { label: 'Itineraries', href: '/itineraries' },
    // Joumana Hozayen (BL2, HT2): the user's own posts and hotel bookings.
    { label: 'My posts', href: '/blog/mine' },
    { label: 'Hotel bookings', href: '/bookings/hotels' },
    { label: 'Flight bookings', href: '/bookings/flights' },
  ],
  airline_moderator: [{ label: 'My airline', href: '/moderator/airline' }],
  hotel_moderator: [{ label: 'My hotel', href: '/moderator/hotel' }],
  admin: [{ label: 'Admin', href: '/admin' }],
};

// A role of null means the visitor is not logged in (a guest).
export function getNavItems(role: UserRole | null): NavItem[] {
  if (role === null) {
    return publicItems;
  }
  return [...publicItems, ...roleItems[role]];
}
