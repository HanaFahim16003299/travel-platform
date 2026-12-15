'use client';
// Task 72 (HTL-01): edit the hotel's details. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { CitySelect } from '@/components/shared/ReferenceSelects';
import { useAction } from '@/lib/use-action';
import { updateHotel } from '@/lib/hotel-moderator-api';
import type { ModeratorHotel } from '@/lib/hotel-moderator-api';

interface HotelDetailsFormProps {
  hotel: ModeratorHotel;
  onSaved: (hotel: ModeratorHotel) => void;
}

type Field = 'name' | 'description' | 'cityId' | 'address' | 'starRating';

export function HotelDetailsForm({ hotel, onSaved }: HotelDetailsFormProps) {
  const { run, pending } = useAction();
  const [form, setForm] = useState({
    name: hotel.name,
    description: hotel.description,
    cityId: hotel.cityId,
    address: hotel.address,
    starRating: hotel.starRating ? String(hotel.starRating) : '',
    amenities: hotel.amenities.join(', '),
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const set = (field: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  function validate() {
    const found: Partial<Record<Field, string>> = {};
    if (!form.name.trim()) found.name = 'Enter the hotel name.';
    if (!form.description.trim()) found.description = 'Enter a description.';
    if (!form.cityId) found.cityId = 'Choose a city.';
    if (!form.address.trim()) found.address = 'Enter the address.';
    if (form.starRating) {
      const stars = Number(form.starRating);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) found.starRating = 'Stars must be a whole number from 1 to 5.';
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validate()) return;
    await run(
      async () => {
        const saved = await updateHotel(hotel._id, {
          name: form.name.trim(),
          description: form.description.trim(),
          cityId: form.cityId,
          address: form.address.trim(),
          starRating: form.starRating ? Number(form.starRating) : undefined,
          amenities: form.amenities.split(',').map((a) => a.trim()).filter(Boolean),
        });
        onSaved(saved);
      },
      { success: 'Hotel details saved.', refresh: false },
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
      <h3 className="text-base font-semibold text-gray-900">Details</h3>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Input label="Hotel name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
        <CitySelect label="City" value={form.cityId} onChange={(value) => set('cityId', value)} error={errors.cityId} />
        <Input label="Address" value={form.address} onChange={(e) => set('address', e.target.value)} error={errors.address} />
        <Input
          label="Star rating (1–5, optional)"
          type="number"
          min={1}
          max={5}
          value={form.starRating}
          onChange={(e) => set('starRating', e.target.value)}
          error={errors.starRating}
        />
        <div className="md:col-span-2">
          <Input
            label="Amenities"
            hint="Separate with commas, for example: wifi, pool, parking"
            value={form.amenities}
            onChange={(e) => set('amenities', e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1 md:col-span-2">
          <label htmlFor="hotel-description" className="text-sm font-medium">Description</label>
          <textarea
            id="hotel-description"
            rows={4}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            aria-invalid={errors.description ? true : undefined}
            className={`w-full rounded-card border bg-white px-3 py-2 text-gray-900 focus:outline-2 focus:outline-offset-1 ${
              errors.description ? 'border-danger-600' : 'border-gray-300 focus:outline-primary-600'
            }`}
          />
          {errors.description && <p className="text-sm text-danger-600">{errors.description}</p>}
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <Button type="submit" isLoading={pending}>Save details</Button>
      </div>
    </form>
  );
}