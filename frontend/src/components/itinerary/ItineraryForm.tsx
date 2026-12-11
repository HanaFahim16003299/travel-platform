'use client';
// Create / edit itinerary form: Hana Fahim
import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError, TextAreaField } from '@/components/itinerary/fields';
import { api } from '@/lib/api';
import { toDateInput } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';
import type { Country, Itinerary } from '@/types/itinerary';

interface ItineraryFormProps {
  countries: Country[];
  // When given, the form edits this itinerary; otherwise it creates a new one.
  itinerary?: Itinerary;
  onDone?: () => void;
  onCancel?: () => void;
}

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 2000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

interface FieldErrors {
  title?: string;
  startDate?: string;
  countries?: string;
}

export function ItineraryForm({ countries, itinerary, onDone, onCancel }: ItineraryFormProps) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [title, setTitle] = useState(itinerary?.title ?? '');
  const [description, setDescription] = useState(itinerary?.description ?? '');
  const [startDate, setStartDate] = useState(itinerary ? toDateInput(itinerary.startDate) : '');
  const [selected, setSelected] = useState<Set<string>>(new Set(itinerary?.countryIds ?? []));
  const [filter, setFilter] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const visibleCountries = useMemo(() => {
    const text = filter.trim().toLowerCase();
    return text ? countries.filter((country) => country.name.toLowerCase().includes(text)) : countries;
  }, [countries, filter]);

  function toggleCountry(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function validate(): FieldErrors {
    const found: FieldErrors = {};
    if (!title.trim()) found.title = 'Enter a title.';
    else if (title.trim().length > TITLE_MAX) found.title = `Use at most ${TITLE_MAX} characters.`;
    if (!DATE_PATTERN.test(startDate)) found.startDate = 'Pick a start date.';
    if (selected.size === 0) found.countries = 'Choose at least one country.';
    return found;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = {
      title: title.trim(),
      description: description.trim(),
      countryIds: [...selected],
      startDate,
    };

    if (itinerary) {
      const ok = await run(() => api(`/itineraries/${itinerary._id}`, { method: 'PATCH', json: body }), {
        success: 'Itinerary saved',
        onError: setFormError,
      });
      if (ok) onDone?.();
      return;
    }

    const created = { id: null as string | null };
    const ok = await run(
      async () => {
        created.id = (await api<Itinerary>('/itineraries', { method: 'POST', json: body }))._id;
      },
      { success: 'Itinerary created', onError: setFormError, refresh: false },
    );
    if (ok && created.id) router.push(`/itineraries/${created.id}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={TITLE_MAX}
        error={errors.title}
        required
      />

      <TextAreaField
        label="Description (optional)"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        maxLength={DESCRIPTION_MAX}
      />

      <Input
        label="Start date"
        type="date"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        error={errors.startDate}
        hint={itinerary ? 'Changing the start date moves every day to the new dates.' : 'Day 1 falls on this date.'}
        required
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Countries</legend>
        {countries.length > 8 && (
          <Input
            label="Find a country"
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        )}
        <ul className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto rounded-card border border-gray-300 p-3 sm:grid-cols-2">
          {visibleCountries.map((country) => (
            <li key={country._id}>
              <label className="flex cursor-pointer items-center gap-2 py-1">
                <input
                  type="checkbox"
                  checked={selected.has(country._id)}
                  onChange={() => toggleCountry(country._id)}
                  className="h-4 w-4 accent-primary-600"
                />
                {country.name}
              </label>
            </li>
          ))}
          {visibleCountries.length === 0 && <li className="text-muted-500">No country matches.</li>}
        </ul>
        {errors.countries && <p className="text-sm text-danger-600">{errors.countries}</p>}
        <p className="text-sm text-muted-500">{selected.size} selected</p>
      </fieldset>

      <FormError message={formError} />

      <div className="flex justify-end gap-3">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={pending}>
          {itinerary ? 'Save changes' : 'Create itinerary'}
        </Button>
      </div>
    </form>
  );
}
