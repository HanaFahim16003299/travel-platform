import type { ReactNode } from 'react';
import { AirlineModeratorShell } from '@/components/moderator/AirlineModeratorShell';

export default function AirlineModeratorLayout({ children }: { children: ReactNode }) {
  return <AirlineModeratorShell>{children}</AirlineModeratorShell>;
}