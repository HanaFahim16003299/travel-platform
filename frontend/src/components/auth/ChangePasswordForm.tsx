'use client';
// Change password: Habiba Karim (F3, ACC-08, ACC-07a, ACC-13)
//
// Also the only page a person can use after an admin gave them a temporary password:
// AuthProvider sends them here until they choose a new one.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError, api } from '@/lib/api';
import { PASSWORD_MESSAGE, PASSWORD_REGEX } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/auth/AuthProvider';

type Field = 'currentPassword' | 'newPassword' | 'confirmPassword';

export function ChangePasswordForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, refresh, logout } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const forced = user?.mustChangePassword ?? false;
  const set = (field: Field, value: string) => setForm((current) => ({ ...current, [field]: value }));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const found: Partial<Record<Field, string>> = {};
    if (!form.currentPassword) found.currentPassword = forced ? 'Enter the temporary password.' : 'Enter your current password.';
    if (!PASSWORD_REGEX.test(form.newPassword)) found.newPassword = PASSWORD_MESSAGE;
    else if (form.newPassword === form.currentPassword) found.newPassword = 'Choose a password different from the current one.';
    if (form.confirmPassword !== form.newPassword) found.confirmPassword = 'The passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await api('/auth/change-password', {
        method: 'PATCH',
        json: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setErrors({ currentPassword: 'That password is not correct.' });
      } else {
        setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Please try again.');
      }
      setSubmitting(false);
      return;
    }

    // The backend issued fresh cookies. Reload the user so the "must change" flag clears.
    try {
      await refresh();
    } catch {
      // Not critical: the next page load asks again.
    }
    showToast('Your password was changed.', 'success');
    router.replace('/');
  }

  return (
    <section className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">{forced ? 'Choose a new password' : 'Change password'}</h1>
      {forced && (
        <p role="status" className="mt-3 rounded-card border border-gray-300 p-3 text-sm">
          An administrator gave you a temporary password. Choose your own before you continue.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-card border border-danger-600 p-3 text-sm text-danger-600">
            {formError}
          </p>
        )}
        <Input
          label={forced ? 'Temporary password' : 'Current password'}
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={(e) => set('currentPassword', e.target.value)}
          error={errors.currentPassword}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={(e) => set('newPassword', e.target.value)}
          error={errors.newPassword}
          hint={PASSWORD_MESSAGE}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(e) => set('confirmPassword', e.target.value)}
          error={errors.confirmPassword}
        />
        <Button type="submit" isLoading={submitting} size="large">
          Change password
        </Button>
        {forced && (
          <Button variant="ghost" onClick={() => void logout()}>
            Log out instead
          </Button>
        )}
      </form>
    </section>
  );
}
