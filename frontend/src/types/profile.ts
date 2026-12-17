// Profile types: Habiba Karim (F3)
// What GET /users/me returns (backend/src/users). Dates arrive as ISO strings.
import type { UserRole } from '@/lib/navigation';

export interface Profile {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: UserRole;
  status: string;
  preferences?: { currency?: string; language?: string };
  createdAt: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Traveller',
  admin: 'Administrator',
  airline_moderator: 'Airline moderator',
  hotel_moderator: 'Hotel moderator',
};
