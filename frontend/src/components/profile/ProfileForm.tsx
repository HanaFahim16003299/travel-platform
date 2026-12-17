'use client';
// Edit my profile (ACC-09): Habiba Karim (F3)
// Sends only the fields that changed, so a slow typist never overwrites something by accident.
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { SelectField } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/auth/AuthProvider';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/itinerary-format';
import type { Profile } from '@/types/profile';

interface ProfileFormProps {
  profile: Profile;
  currencies: string[];
}

const MAX_NAME_LENGTH = 50; // the backend allows at most 50 characters
const PHONE_PATTERN = /^\+?[0-9\s-]{7,20}$/; // same rule as the backend
const DEFAULT_CURRENCY = PLATFORM_CURRENCY;

type Field = 'firstName' | 'lastName' | 'phone' | 'currency';

interface ProfileChanges {
  firstName?: string;
  lastName?: string;
  // null removes the phone number.
  phone?: string | null;
  preferences?: { currency: string };
}

export function ProfileForm({ profile, currencies }: ProfileFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { refresh } = useAuth();
  const savedCurrency = profile.preferences?.currency ?? DEFAULT_CURRENCY;
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [currency, setCurrency] = useState(savedCurrency);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // The currency list comes from the reference data. Keep the saved one selectable even if it is missing.
  const currencyOptions = currencies.includes(currency) ? currencies : [currency, ...currencies];

  function collectChanges(): ProfileChanges {
    const changes: ProfileChanges = {};
    if (firstName.trim() !== profile.firstName) changes.firstName = firstName.trim();
    if (lastName.trim() !== profile.lastName) changes.lastName = lastName.trim();
    if (phone.trim() !== (profile.phone ?? '')) changes.phone = phone.trim() === '' ? null : phone.trim();
    if (currency !== savedCurrency) changes.preferences = { currency };
    return changes;
  }

  const changes = collectChanges();
  const dirty = Object.keys(changes).length > 0;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const found: Partial<Record<Field, string>> = {};
    if (!firstName.trim()) found.firstName = 'Enter your first name.';
    else if (firstName.trim().length > MAX_NAME_LENGTH) found.firstName = `Use ${MAX_NAME_LENGTH} characters or fewer.`;
    if (!lastName.trim()) found.lastName = 'Enter your last name.';
    else if (lastName.trim().length > MAX_NAME_LENGTH) found.lastName = `Use ${MAX_NAME_LENGTH} characters or fewer.`;
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      found.phone = 'Use 7 to 20 digits, spaces or dashes, with an optional + at the start.';
    }
    setErrors(found);
    if (Object.keys(found).length > 0 || !dirty) return;

    setSaving(true);
    try {
      await api('/users/me', { method: 'PATCH', json: changes });
      // The header shows the first name, so ask the session again.
      await refresh().catch(() => {});
      router.refresh();
      showToast('Profile updated', 'success');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.push('/login?next=%2Fprofile'); // the session ended while the form was open
      } else if (error instanceof ApiError && error.status === 400 && /currency/i.test(error.message)) {
        setErrors({ currency: 'That currency is not supported.' });
      } else {
        setFormError(errorMessage(error));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="rounded-card bg-red-50 px-3 py-2 text-sm text-danger-700">
          {formError}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="First name"
          autoComplete="given-name"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          error={errors.firstName}
        />
        <Input
          label="Last name"
          autoComplete="family-name"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          error={errors.lastName}
        />
      </div>
      <Input
        label="Phone (optional)"
        type="tel"
        autoComplete="tel"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
        error={errors.phone}
        hint="Leave it empty to remove your phone number."
      />
      <SelectField
        label="Preferred currency"
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        error={errors.currency}
        hint="Your itinerary budgets are shown in this currency."
      >
        {currencyOptions.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </SelectField>
      <div className="flex items-center gap-3">
        <Button type="submit" isLoading={saving} disabled={!dirty}>
          Save changes
        </Button>
        {!dirty && <p className="text-sm text-muted-500">No changes to save.</p>}
      </div>
    </form>
  );
}
