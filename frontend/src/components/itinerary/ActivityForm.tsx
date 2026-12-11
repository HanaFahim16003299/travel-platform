'use client';
// Add / edit an activity: Hana Fahim
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError, SelectField, TextAreaField } from '@/components/itinerary/fields';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import type { Activity } from '@/types/itinerary';

interface ActivityFormProps {
  itineraryId: string;
  dayId: string;
  currencies: string[];
  defaultCurrency: string;
  // When given, the form edits this activity; otherwise it adds a new one.
  activity?: Activity;
  onDone: () => void;
  onCancel: () => void;
}

const NAME_MAX = 120;
const DESCRIPTION_MAX = 2000;

export function ActivityForm({ itineraryId, dayId, currencies, defaultCurrency, activity, onDone, onCancel }: ActivityFormProps) {
  const { run, pending } = useAction();
  const [name, setName] = useState(activity?.name ?? '');
  const [description, setDescription] = useState(activity?.description ?? '');
  const [time, setTime] = useState(activity?.time ?? '');
  const [cost, setCost] = useState(activity?.cost !== undefined ? String(activity.cost) : '');
  const [currency, setCurrency] = useState(activity?.currency ?? defaultCurrency);
  const [errors, setErrors] = useState<{ name?: string; description?: string; cost?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found: typeof errors = {};
    if (!name.trim()) found.name = 'Enter a name.';
    if (!description.trim()) found.description = 'Enter a short description.';
    const hasCost = cost.trim() !== '';
    const amount = Number(cost);
    if (hasCost && (!Number.isFinite(amount) || amount < 0)) found.cost = 'Enter an amount of 0 or more.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // When editing, a cleared time or cost is sent as null: that is how the API clears it.
    const body = {
      name: name.trim(),
      description: description.trim(),
      time: time || (activity ? null : undefined),
      ...(hasCost
        ? { cost: amount, currency }
        : activity?.cost !== undefined
          ? { cost: null }
          : {}),
    };
    const ok = await run(
      () =>
        activity
          ? api(`/activities/${activity._id}`, { method: 'PATCH', json: body })
          : api(`/itineraries/${itineraryId}/days/${dayId}/activities`, { method: 'POST', json: body }),
      { success: activity ? 'Activity saved' : 'Activity added', onError: setFormError },
    );
    if (ok) onDone();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} error={errors.name} required />
      <TextAreaField
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        maxLength={DESCRIPTION_MAX}
        error={errors.description}
        required
      />
      <Input
        label="Time (optional)"
        type="time"
        value={time}
        onChange={(e) => setTime(e.target.value)}
        hint="Local time in the city of this day."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Cost (optional)"
          inputMode="decimal"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
          error={errors.cost}
        />
        <SelectField label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)} disabled={cost.trim() === ''}>
          {currencies.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </SelectField>
      </div>
      <FormError message={formError} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={pending}>
          {activity ? 'Save activity' : 'Add activity'}
        </Button>
      </div>
    </form>
  );
}
