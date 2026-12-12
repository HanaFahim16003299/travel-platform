// Where each role lands after logging in: Habiba Karim (F3, ACC-04).
// The paths match the role links in lib/navigation.ts.
import type { UserRole } from '@/lib/navigation';

const roleHome: Record<UserRole, string> = {
  user: '/',
  admin: '/admin',
  airline_moderator: '/moderator/airline',
  hotel_moderator: '/moderator/hotel',
};

export const getRoleHome = (role: UserRole): string => roleHome[role];
