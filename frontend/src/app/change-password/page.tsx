import type { Metadata } from 'next';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { RequireRole } from '@/components/auth/RequireRole';

export const metadata: Metadata = { title: 'Change password' };

export default function ChangePasswordPage() {
  return (
    <RequireRole>
      <ChangePasswordForm />
    </RequireRole>
  );
}
