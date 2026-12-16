import type { ReactNode } from 'react';
import { HotelModeratorShell } from '@/components/moderator/HotelModeratorShell';

export default function HotelModeratorLayout({ children }: { children: ReactNode }) {
  return <HotelModeratorShell>{children}</HotelModeratorShell>;
}