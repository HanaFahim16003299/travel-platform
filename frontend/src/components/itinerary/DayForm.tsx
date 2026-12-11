'use client';
// Add / edit a day: Hana Fahim
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError, SelectField, TextAreaField } from '@/components/itinerary/fields';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import type { City, ItineraryDay } from '@/types/itinerary';

interface DayFormProps {
  itineraryId: string;
  // Cities of the itinerary's countries come first in the list.
  cities: City[];
  preferredCountryCodes: string[];
  dayCount: number;
  // When given, the form edits this day; otherwise it adds a new one.
  day?: ItineraryDay;
  onDone: () => void;
  onCancel: () => void;
}

const TITLE_MAX = 120;
const NOTES_MAX = 2000;

export function DayForm({ itineraryId, cities, preferredCountryCodes, dayCount, day, onDone, onCancel }: DayFormProps) {
  const { run, pending } = useAction();
  const [cityId, setCityId] = useState(day?.cityId ?? '');
  const [title, setTitle] = useState(day?.title ?? '');
  const [notes, setNotes] = useState(day?.notes ?? '');
  const [position, setPosition] = useState('');
  const [cityError, setCityError] = useState<string | undefined>();
  const [positionError, setPositionError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  const inItinerary = cities.filter((city) => preferredCountryCodes.includes(city.countryCode));
  const others = cities.filter((city) => !preferredCountryCodes.includes(city.countryCode));
  const label = (city: City) => `${city.name} (${city.countryCode})`;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setCityError(cityId ? undefined : 'Choose a city.');
    let insertAt: number | undefined;
    if (!day && position.trim() !== '') {
      const number = Number(position);
      if (!Number.isInteger(number) || number < 1 || number > dayCount + 1) {
        setPositionError(`Enter a whole number from 1 to ${dayCount + 1}, or leave it empty.`);
        return;
      }
      insertAt = number;
    }
    setPositionError(undefined);
    if (!cityId) return;

    // The API refuses an empty title, so a title is only sent when it has text. Notes may be
    // empty, so when editing an empty note is sent and really clears the old one.
    const body = day
      ? { cityId, ...(title.trim() && { title: title.trim() }), notes: notes.trim() }
      : {
          cityId,
          ...(title.trim() && { title: title.trim() }),
          ...(notes.trim() && { notes: notes.trim() }),
          ...(insertAt !== undefined && { position: insertAt }),
        };
    const ok = await run(
      () =>
        day
          ? api(`/itineraries/${itineraryId}/days/${day._id}`, { method: 'PATCH', json: body })
          : api(`/itineraries/${itineraryId}/days`, { method: 'POST', json: body }),
      { success: day ? 'Day saved' : 'Day added', onError: setFormError },
    );
    if (ok) onDone();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <SelectField label="City" value={cityId} onChange={(event) => setCityId(event.target.value)} error={cityError} required>
        <option value="">Choose a city</option>
        {inItinerary.length > 0 && (
          <optgroup label="Countries of this itinerary">
            {inItinerary.map((city) => (
              <option key={city._id} value={city._id}>
                {label(city)}
              </option>
            ))}
          </optgroup>
        )}
        {others.length > 0 && (
          <optgroup label={inItinerary.length > 0 ? 'Other cities' : 'Cities'}>
            {others.map((city) => (
              <option key={city._id} value={city._id}>
                {label(city)}
              </option>
            ))}
          </optgroup>
        )}
      </SelectField>

      <Input
        label="Title (optional)"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={TITLE_MAX}
        hint={day?.title ? 'A title can be changed but not removed.' : undefined}
      />
      <TextAreaField
        label="Notes (optional)"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        maxLength={NOTES_MAX}
      />

      {!day && (
        <Input
          label="Insert as day number (optional)"
          inputMode="numeric"
          value={position}
          onChange={(event) => setPosition(event.target.value)}
          error={positionError}
          hint="Leave empty to add the day at the end. Later days move down."
        />
      )}

      <FormError message={formError} />

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" isLoading={pending}>
          {day ? 'Save day' : 'Add day'}
        </Button>
      </div>
    </form>
  );
}
