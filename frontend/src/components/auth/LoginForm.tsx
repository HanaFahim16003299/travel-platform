'use client';
// Login form: Habiba Karim (F3, ACC-04, ACC-05)
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError } from '@/lib/api';
import { getRoleHome } from '@/lib/role-home';
import { isEmail, safeNext } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/components/auth/AuthProvider';

interface LoginFormProps {
  next?: string;
  expired?: boolean;
}

export function LoginForm({ next, expired = false }: LoginFormProps) {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in (or just logged in): go where the person was headed, or to
  // their role's own page (ACC-04) when they were not headed anywhere in particular.
  useEffect(() => {
    if (loading || !user) return;
    if (user.mustChangePassword) {
      router.replace('/change-password');
      return;
    }
    const target = safeNext(next);
    router.replace(target !== '/' ? target : getRoleHome(user.role));
  }, [loading, user, router, next]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const badEmail = isEmail(email) ? '' : 'Enter a valid email address.';
    const badPassword = password ? '' : 'Enter your password.';
    setEmailError(badEmail);
    setPasswordError(badPassword);
    if (badEmail || badPassword) return;

    setSubmitting(true);
    try {
      await login(email, password);
      // The effect above does the redirect once the user is stored.
    } catch (error) {
      // 401: wrong email or password. 403: account locked or suspended (the message says which).
      setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">Log in</h1>

      {expired && (
        <p role="status" className="mt-3 rounded-card border border-gray-300 p-3 text-sm">
          Your session expired. Please log in again.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-card border border-danger-600 p-3 text-sm text-danger-600">
            {formError}
          </p>
        )}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
        />
        <Button type="submit" isLoading={submitting} size="large">
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-500">
        New here?{' '}
        <Link href="/register" className="font-medium text-primary-600 hover:underline">
          Create an account
        </Link>
      </p>
    </section>
  );
}
