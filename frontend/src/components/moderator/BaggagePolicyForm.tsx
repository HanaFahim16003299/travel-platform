'use client';
// Task 81 (FLT-08): carry-on, checked and extra baggage rules. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { useAction } from '@/lib/use-action';
import { updateBaggagePolicy } from '@/lib/airline-moderator-api';
import type { BaggagePolicy, ModeratorAirline } from '@/lib/airline-moderator-api';

interface BaggagePolicyFormProps {
  airline: ModeratorAirline;
  onSaved: (airline: ModeratorAirline) => void;
}

type Field = 'carryOnBags' | 'carryOnWeightKg' | 'checkedBags' | 'checkedBagWeightKg' | 'maxExtraBags' | 'extraBagPrice';

const text = (value: number | undefined) => (value === undefined || value === null ? '' : String(value));

export function BaggagePolicyForm({ airline, onSaved }: BaggagePolicyFormProps) {
  const { run, pending } = useAction();
  const policy = airline.baggagePolicy;
  const [form, setForm] = useState<Record<Field, string>>({
    carryOnBags: text(policy.carryOnBags),
    carryOnWeightKg: text(policy.carryOnWeightKg),
    checkedBags: text(policy.checkedBags),
    checkedBagWeightKg: text(policy.checkedBagWeightKg),
    maxExtraBags: text(policy.maxExtraBags),
    extraBagPrice: text(policy.extraBagPrice),
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const set = (field: Field, value: string) => setForm((current) => ({ ...current, [field]: value }));

  function validate() {
    const found: Partial<Record<Field, string>> = {};
    const whole = (field: Field, label: string) => {
      const n = Number(form[field]);
      if (form[field] === '' || !Number.isInteger(n) || n < 0) found[field] = `${label}: a whole number, 0 or more.`;
    };
    const weight = (field: Field, required: boolean) => {
      if (form[field] === '') {
        if (required) found[field] = 'Enter a weight in kg (0 or more).';
        return;
      }
      if (Number.isNaN(Number(form[field])) || Number(form[field]) < 0) found[field] = 'Enter a weight in kg (0 or more).';
    };

    whole('carryOnBags', 'Carry-on bags');
    whole('checkedBags', 'Checked bags');
    whole('maxExtraBags', 'Extra bags');
    weight('carryOnWeightKg', false);
    weight('checkedBagWeightKg', true);

    const extraAllowed = Number(form.maxExtraBags) > 0;
    if (extraAllowed && !(Number(form.extraBagPrice) > 0)) {
      found.extraBagPrice = 'Passengers can buy extra bags, so enter a price above 0.';
    } else if (form.extraBagPrice !== '' && !(Number(form.extraBagPrice) > 0)) {
      found.extraBagPrice = 'The price must be above 0, or leave it empty.';
    }

    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validate()) return;

    const input: Partial<BaggagePolicy> = {
      carryOnBags: Number(form.carryOnBags),
      checkedBags: Number(form.checkedBags),
      checkedBagWeightKg: Number(form.checkedBagWeightKg),
      maxExtraBags: Number(form.maxExtraBags),
    };
    // Optional fields: only send them when filled in.
    if (form.carryOnWeightKg !== '') input.carryOnWeightKg = Number(form.carryOnWeightKg);
    if (form.extraBagPrice !== '') input.extraBagPrice = Number(form.extraBagPrice);

    await run(
      async () => onSaved(await updateBaggagePolicy(airline._id, input)),
      { success: 'Baggage policy saved.', refresh: false },
    );
  }

  const field = (name: Field, label: string, extra: Partial<React.ComponentProps<typeof Input>> = {}) => (
    <Input
      label={label}
      type="number"
      min={0}
      value={form[name]}
      onChange={(e) => set(name, e.target.value)}
      error={errors[name]}
      {...extra}
    />
  );

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
      <h3 className="text-base font-semibold text-gray-900">Baggage policy</h3>
      <p className="mt-1 text-sm text-muted-500">What every passenger may bring for free, and what extra bags cost.</p>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-gray-900">Carry-on (cabin) baggage</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          {field('carryOnBags', 'Carry-on bags per passenger')}
          {field('carryOnWeightKg', 'Max weight per carry-on (kg, optional)', { step: '0.5' })}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-gray-900">Checked baggage (included)</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          {field('checkedBags', 'Free checked bags per passenger')}
          {field('checkedBagWeightKg', 'Max weight per checked bag (kg)', { step: '0.5' })}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-gray-900">Extra checked bags (paid)</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          {field('maxExtraBags', 'Max extra bags per passenger', { hint: '0 means passengers cannot buy extra bags.' })}
          {field('extraBagPrice', `Price per extra bag (${PLATFORM_CURRENCY})`, { step: '0.01', min: 0.01 })}
        </div>
      </fieldset>

      <div className="mt-6 flex justify-end">
        <Button type="submit" isLoading={pending}>Save baggage policy</Button>
      </div>
    </form>
  );
}