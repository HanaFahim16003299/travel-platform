'use client';
// Task 81 (FLT-01): edit the airline's details. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAction } from '@/lib/use-action';
import { updateAirline } from '@/lib/airline-moderator-api';
import type { ModeratorAirline } from '@/lib/airline-moderator-api';

interface AirlineDetailsFormProps {
  airline: ModeratorAirline;
  onSaved: (airline: ModeratorAirline) => void;
}

type Field = 'name' | 'code';
const CODE_PATTERN = /^[A-Z0-9]{2,3}$/;

export function AirlineDetailsForm({ airline, onSaved }: AirlineDetailsFormProps) {
  const { run, pending } = useAction();
  const [form, setForm] = useState({
    name: airline.name,
    code: airline.code,
    country: airline.country ?? '',
    description: airline.description ?? '',
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');

  const set = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));

  function validate() {
    const found: Partial<Record<Field, string>> = {};
    if (!form.name.trim()) found.name = 'Enter the airline name.';
    if (!CODE_PATTERN.test(form.code.trim().toUpperCase())) found.code = 'The code has 2 or 3 letters or digits, for example "MS".';
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;
    await run(
      async () => {
        const saved = await updateAirline(airline._id, {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          country: form.country.trim(),
          description: form.description.trim(),
        });
        onSaved(saved);
      },
      { success: 'Airline details saved.', onError: setFormError, refresh: false },
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
      <h3 className="text-base font-semibold text-gray-900">Details</h3>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Input label="Airline name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <Input
          label="Airline code"
          hint="2 or 3 letters or digits, shown on every flight number"
          maxLength={3}
          value={form.code}
          onChange={(e) => set('code', e.target.value.toUpperCase())}
          error={errors.code}
        />
        <Input label="Country (optional)" value={form.country} onChange={(e) => set('country', e.target.value)} />
        <div className="flex flex-col gap-1 md:col-span-2">
          <label htmlFor="airline-description" className="text-sm font-medium">Description (optional)</label>
          <textarea
            id="airline-description"
            rows={3}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            className="w-full rounded-card border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-2 focus:outline-offset-1 focus:outline-primary-600"
          />
        </div>
      </div>

      {formError && (
        <p role="alert" className="mt-4 text-sm text-danger-600">
          {formError}
        </p>
      )}

      <div className="mt-6 flex justify-end">
        <Button type="submit" isLoading={pending}>Save details</Button>
      </div>
    </form>
  );
}