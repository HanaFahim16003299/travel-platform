'use client';
// Task 73 (HTL-03, HTL-05): one form to add or edit a room. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAction } from '@/lib/use-action';
import { ROOM_TYPES, createRoom, updateRoom } from '@/lib/hotel-moderator-api';
import type { Room, RoomType } from '@/lib/hotel-moderator-api';

interface RoomFormProps {
  hotelId: string;
  /** Leave out to add a new room; pass a room to edit it. */
  room?: Room;
  onSaved: () => void;
  onCancel: () => void;
}

type Field = 'name' | 'beds' | 'maxAdults' | 'maxChildren' | 'pricePerNight';

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

export function RoomForm({ hotelId, room, onSaved, onCancel }: RoomFormProps) {
  const { run, pending } = useAction();
  const editing = room !== undefined;

  const [form, setForm] = useState({
    name: room?.name ?? '',
    type: room?.type ?? ('double' as RoomType),
    beds: room ? String(room.beds) : '1',
    maxAdults: room ? String(room.maxAdults) : '2',
    maxChildren: room ? String(room.maxChildren) : '0',
    pricePerNight: room ? String(room.pricePerNight) : '',
    amenities: room ? room.amenities.join(', ') : '',
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState('');

  const set = (field: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  function validate() {
    const found: Partial<Record<Field, string>> = {};
    const wholeAtLeast = (value: string, min: number) => Number.isInteger(Number(value)) && value !== '' && Number(value) >= min;

    if (!form.name.trim()) found.name = 'Enter a room name, for example "Room 101".';
    if (!wholeAtLeast(form.beds, 1)) found.beds = 'At least 1 bed (whole number).';
    if (!wholeAtLeast(form.maxAdults, 1)) found.maxAdults = 'At least 1 adult (whole number).';
    if (!wholeAtLeast(form.maxChildren, 0)) found.maxChildren = '0 or more (whole number).';
    if (!PRICE_PATTERN.test(form.pricePerNight) || Number(form.pricePerNight) < 0.01) {
      found.pricePerNight = 'Enter a price of at least 0.01, with up to 2 decimals.';
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    const input = {
      name: form.name.trim(),
      type: form.type,
      beds: Number(form.beds),
      maxAdults: Number(form.maxAdults),
      maxChildren: Number(form.maxChildren),
      pricePerNight: Number(form.pricePerNight),
      amenities: form.amenities.split(',').map((a) => a.trim()).filter(Boolean),
    };

    const ok = await run(
      () => (editing ? updateRoom(hotelId, room._id, input) : createRoom(hotelId, input)),
      { success: editing ? 'Room updated.' : 'Room added.', onError: setFormError, refresh: false },
    );
    if (ok) onSaved();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Room name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />

        <div className="flex flex-col gap-1">
          <label htmlFor="room-type" className="text-sm font-medium">Room type</label>
          <select
            id="room-type"
            value={form.type}
            onChange={(e) => set('type', e.target.value)}
            className="h-10 w-full rounded-card border border-gray-300 bg-white px-3 text-gray-900 capitalize focus:outline-2 focus:outline-offset-1 focus:outline-primary-600"
          >
            {ROOM_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <Input label="Beds" type="number" min={1} value={form.beds} onChange={(e) => set('beds', e.target.value)} error={errors.beds} />
        <Input
          label="Price per night"
          type="number"
          min={0.01}
          step="0.01"
          value={form.pricePerNight}
          onChange={(e) => set('pricePerNight', e.target.value)}
          error={errors.pricePerNight}
        />
        <Input label="Max adults" type="number" min={1} value={form.maxAdults} onChange={(e) => set('maxAdults', e.target.value)} error={errors.maxAdults} />
        <Input label="Max children" type="number" min={0} value={form.maxChildren} onChange={(e) => set('maxChildren', e.target.value)} error={errors.maxChildren} />

        <div className="sm:col-span-2">
          <Input
            label="Amenities (optional)"
            hint="Separate with commas, for example: wifi, air conditioning"
            value={form.amenities}
            onChange={(e) => set('amenities', e.target.value)}
          />
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-sm text-danger-600">
          {formError}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={pending}>
          {editing ? 'Save changes' : 'Add room'}
        </Button>
      </div>
    </form>
  );
}