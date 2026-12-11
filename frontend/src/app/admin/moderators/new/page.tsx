'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createModerator, listAdminProviders } from '@/lib/admin-api';
import type { AdminProvider, ProviderType } from '@/lib/admin-api';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';

export default function CreateModeratorPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [providerType, setProviderType] = useState<ProviderType>('hotel');
  const [providerId, setProviderId] = useState('');

  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listAdminProviders(providerType, { page: 1, limit: 100 })
      .then((res) => {
        if (active) setProviders(res.data ?? []);
      })
      .catch(() => {
        if (active) setProviders([]);
      })
      .finally(() => {
        if (active) setLoadingProviders(false);
      });
    return () => {
      active = false;
    };
  }, [providerType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await createModerator({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
        providerType,
        providerId,
      });
      showToast('Moderator account created', 'success');
      router.push('/admin/accounts');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create moderator.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-card border border-gray-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-gray-900">Create Moderator Account (ACC-13)</h2>
      <p className="mt-1 text-sm text-muted-500">
        Assign a moderator to one hotel or airline. They must change the temporary password on first login.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="First name"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <Input
            label="Last name"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>

        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Input
          label="Temporary password"
          type="password"
          required
          hint="8–64 characters, including uppercase, lowercase, and a number."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="provider-type" className="text-sm font-medium">
              Provider type
            </label>
            <select
              id="provider-type"
              value={providerType}
              onChange={(e) => {
                setProviderType(e.target.value as ProviderType);
                setProviderId('');
                setLoadingProviders(true);
              }}
              className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600"
            >
              <option value="hotel">Hotel</option>
              <option value="airline">Airline</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="provider-id" className="text-sm font-medium">
              Assigned provider
            </label>
            <select
              id="provider-id"
              required
              disabled={loadingProviders}
              value={providerId}
              onChange={(e) => setProviderId(e.target.value)}
              className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-primary-600 disabled:opacity-50"
            >
              <option value="">
                {loadingProviders ? 'Loading providers...' : `Select ${providerType}...`}
              </option>
              {providers.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} {p.code ? `(${p.code})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger-600">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={() => router.push('/admin/accounts')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting}>
            Create moderator
          </Button>
        </div>
      </form>
    </div>
  );
}
