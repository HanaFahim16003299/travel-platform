'use client';
// Task 83 (FLT-04): add a cabin to a flight, or edit one. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { useAction } from '@/lib/use-action';
import { CABIN_CLASSES, addCabin, soldSeats, updateCabin } from '@/lib/airline-moderator-api';
import type { CabinClass, CabinInput, FlightCabin } from '@/lib/airline-moderator-api';

interface CabinFormProps {
  flightId: string;
  /** Leave out to add a cabin; pass one to edit it. */
  cabin?: FlightCabin;
  /** Classes the flight already has, so they cannot be chosen twice. */
  usedClasses: CabinClass[];
  onSaved: () => void;
  onCancel: () => void;
}

export function CabinForm({ flightId, cabin, usedClasses, onSaved, onCancel }: CabinFormProps) {
  const { run, pending } = useAction();
  const editing = cabin !== undefined;
  const sold = cabin ? soldSeats(cabin) : 0;
  const minSeats = Math.max(1, sold);

  // Classes this cabin may use: its own, plus any the flight does not have yet.
  const choices = CABIN_CLASSES.filter((c) => c.value === cabin?.cabinClass || !usedClasses.includes(c.value));

  const initial = {
    cabinClass: cabin?.cabinClass ?? choices[0]?.value ?? 'economy',
    capacity: cabin ? String(cabin.capacity) : '',
    price: cabin ? String(cabin.price) : '',
    freeCheckedBags: cabin?.freeCheckedBags !== undefined ? String(cabin.freeCheckedBags) : '1',
    checkedBagWeightKg: cabin?.checkedBagWeightKg !== undefined ? String(cabin.checkedBagWeightKg) : '23',
  };
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');

  const set = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));

  function validate(): string {
    const seats = Number(form.capacity);
    if (!Number.isInteger(seats) || seats < minSeats) {
      return sold > 0
        ? `Seats must be a whole number of at least ${sold}: that many are already sold.`
        : 'Seats must be a whole number, at least 1.';
    }
    if (!(Number(form.price) > 0)) return 'The ticket price must be above 0.';
    const bags = Number(form.freeCheckedBags);
    if (form.freeCheckedBags === '' || !Number.isInteger(bags) || bags < 0) return 'Free checked bags: a whole number, 0 or more.';
    if (!(Number(form.checkedBagWeightKg) > 0)) return 'Bag weight must be above 0 kg.';
    return '';
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    const input: CabinInput = {
      cabinClass: form.cabinClass as CabinClass,
      capacity: Number(form.capacity),
      price: Number(form.price),
      freeCheckedBags: Number(form.freeCheckedBags),
      checkedBagWeightKg: Number(form.checkedBagWeightKg),
    };

    const ok = await run(
      () => {
        if (!editing) return addCabin(flightId, input);
        // Send only what changed.
        const changes = Object.fromEntries(
          Object.entries(input).filter(([key, value]) => String(value) !== initial[key as keyof typeof initial]),
        );
        return updateCabin(flightId, cabin._id, changes);
      },
      { success: editing ? 'Cabin updated.' : 'Cabin added.', onError: setError, refresh: false },
    );
    if (ok) onSaved();
  }

  if (choices.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-500">This flight already has all four cabin classes.</p>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onCancel}>Close</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="cabin-class" className="text-sm font-medium">Class</label>
          <select
            id="cabin-class"
            value={form.cabinClass}
            onChange={(e) => set('cabinClass', e.target.value)}
            className="h-10 rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-offset-1 focus:outline-primary-600"
          >
            {choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <Input
          label="Seats"
          type="number"
          min={minSeats}
          value={form.capacity}
          onChange={(e) => set('capacity', e.target.value)}
          hint={sold > 0 ? `${sold} already sold, so at least ${sold}.` : undefined}
        />
        <Input
          label={`Ticket price (${PLATFORM_CURRENCY})`}
          type="number"
          min={0.01}
          step="0.01"
          value={form.price}
          onChange={(e) => set('price', e.target.value)}
          hint={editing ? 'A new price applies to new bookings only.' : undefined}
        />
        <Input
          label="Free checked bags"
          type="number"
          min={0}
          value={form.freeCheckedBags}
          onChange={(e) => set('freeCheckedBags', e.target.value)}
        />
        <Input
          label="Max kg per bag"
          type="number"
          min={1}
          step="0.5"
          value={form.checkedBagWeightKg}
          onChange={(e) => set('checkedBagWeightKg', e.target.value)}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={pending}>
          {editing ? 'Save changes' : 'Add cabin'}
        </Button>
      </div>
    </form>
  );
}