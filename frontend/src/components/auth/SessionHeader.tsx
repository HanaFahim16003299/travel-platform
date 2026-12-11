'use client';
// Connects the Header to the session: Habiba Karim (F3)
import { Header } from '@/components/layout/Header';
import { useAuth } from '@/components/auth/AuthProvider';
import { UserMenu } from '@/components/auth/UserMenu';

export function SessionHeader() {
  const { user } = useAuth();
  return <Header role={user?.role ?? null} userMenu={<UserMenu />} />;
}
