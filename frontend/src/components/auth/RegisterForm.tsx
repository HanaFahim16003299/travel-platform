'use client';
// Register form: Habiba Karim (F3, ACC-01)
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError, api } from '@/lib/api';
import { PASSWORD_MESSAGE, PASSWORD_REGEX, isEmail } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/auth/AuthProvider';

type Field = 'firstName' | 'lastName' | 'email' | 'password' | 'confirmPassword' | 'acceptTerms';
type Errors = Partial<Record<Field, string>>;

export function RegisterForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const { user, loading, login } = useAuth();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in: nothing to do here.
  useEffect(() => {
    if (!loading && user) router.replace('/');
  }, [loading, user, router]);

  const set = (field: keyof typeof form, value: string | boolean) =>
    setForm((current) => ({ ...current, [field]: value }));

  function validate(): Errors {
    const found: Errors = {};
    if (!form.firstName.trim()) found.firstName = 'Enter your first name.';
    else if (form.firstName.trim().length > 50) found.firstName = 'Use 50 characters or fewer.';
    if (!form.lastName.trim()) found.lastName = 'Enter your last name.';
    else if (form.lastName.trim().length > 50) found.lastName = 'Use 50 characters or fewer.';
    if (!isEmail(form.email)) found.email = 'Enter a valid email address.';
    if (!PASSWORD_REGEX.test(form.password)) found.password = PASSWORD_MESSAGE;
    if (form.confirmPassword !== form.password) found.confirmPassword = 'The passwords do not match.';
    if (!form.acceptTerms) found.acceptTerms = 'You must accept the terms and privacy policy.';
    return found;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await api('/auth/register', {
        method: 'POST',
        json: {
          email: form.email.trim(),
          password: form.password,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          acceptTerms: form.acceptTerms,
        },
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ email: 'This email is already registered. Try logging in.' });
      } else {
        setFormError(error instanceof ApiError ? error.message : 'Something went wrong. Please try again.');
      }
      setSubmitting(false);
      return;
    }

    // The account exists. Log in straight away so the person does not have to type it all again.
    try {
      await login(form.email, form.password);
      showToast('Welcome! Your account was created.', 'success');
      router.replace('/');
    } catch {
      showToast('Account created. Please log in.', 'success');
      router.replace('/login');
    }
  }

  return (
    <section className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mt-1 text-muted-500">Book hotels and flights, plan trips and share your stories.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
        {formError && (
          <p role="alert" className="rounded-card border border-danger-600 p-3 text-sm text-danger-600">
            {formError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="First name"
            autoComplete="given-name"
            value={form.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            error={errors.firstName}
          />
          <Input
            label="Last name"
            autoComplete="family-name"
            value={form.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            error={errors.lastName}
          />
        </div>

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          error={errors.email}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          error={errors.password}
          hint={PASSWORD_MESSAGE}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(e) => set('confirmPassword', e.target.value)}
          error={errors.confirmPassword}
        />

        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.acceptTerms}
              onChange={(e) => set('acceptTerms', e.target.checked)}
              aria-invalid={errors.acceptTerms ? true : undefined}
              aria-describedby={errors.acceptTerms ? 'terms-error' : undefined}
              className="mt-1 h-4 w-4"
            />
            <span>I accept the terms and privacy policy.</span>
          </label>
          {errors.acceptTerms && (
            <p id="terms-error" className="text-sm text-danger-600">
              {errors.acceptTerms}
            </p>
          )}
        </div>

        <Button type="submit" isLoading={submitting} size="large">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary-600 hover:underline">
          Log in
        </Link>
      </p>
    </section>
  );
}
