'use client';
// Days of an itinerary: add, edit, delete, reorder: Hana Fahim
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { DayForm } from '@/components/itinerary/DayForm';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format-date';
import { cityLabel } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';
import type { City, ItineraryDay } from '@/types/itinerary';

// The backend allows at most 60 days (ITN-05).
const MAX_DAYS = 60;

interface DayListProps {
  itineraryId: string;
  days: ItineraryDay[];
  cities: City[];
  cityNames: Map<string, string>;
  countryCodes: string[];
  // Content shown inside each day, such as its activities and budget.
  renderDayExtras?: (day: ItineraryDay) => ReactNode;
}

type DialogState = { kind: 'add' } | { kind: 'edit'; day: ItineraryDay } | null;

export function DayList({ itineraryId, days, cities, cityNames, countryCodes, renderDayExtras }: DayListProps) {
  const { run, pending } = useAction();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<ItineraryDay | null>(null);

  function move(index: number, offset: -1 | 1) {
    const ids = days.map((day) => day._id);
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    return run(() => api(`/itineraries/${itineraryId}/days/reorder`, { method: 'PATCH', json: { dayIds: ids } }), {
      success: 'Days reordered',
    });
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const ok = await run(() => api(`/itineraries/${itineraryId}/days/${toDelete._id}`, { method: 'DELETE' }), {
      success: 'Day deleted',
    });
    if (ok) setToDelete(null);
  }

  return (
    <section aria-labelledby="days-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="days-heading" className="text-xl font-semibold">
          Days
        </h2>
        <Button onClick={() => setDialog({ kind: 'add' })} disabled={days.length >= MAX_DAYS}>
          Add a day
        </Button>
      </div>

      {days.length === 0 ? (
        <EmptyState title="No days yet" message="Add the first day of your trip and choose the city you will be in.">
          <Button onClick={() => setDialog({ kind: 'add' })}>Add a day</Button>
        </EmptyState>
      ) : (
        <ol className="flex flex-col gap-4">
          {days.map((day, index) => (
            <li key={day._id} className="rounded-card border border-gray-200 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold wrap-break-word">
                    Day {day.dayNumber} · {cityLabel(cityNames, day.cityId)}
                  </h3>
                  <p className="text-sm text-muted-500">{formatDate(day.date)}</p>
                  {day.title && <p className="mt-1 font-medium wrap-break-word">{day.title}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => move(index, -1)}
                    disabled={index === 0 || pending}
                    aria-label={`Move day ${day.dayNumber} up`}
                  >
                    Up
                  </Button>
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => move(index, 1)}
                    disabled={index === days.length - 1 || pending}
                    aria-label={`Move day ${day.dayNumber} down`}
                  >
                    Down
                  </Button>
                  <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'edit', day })}>
                    Edit
                  </Button>
                  <Button variant="danger" size="small" onClick={() => setToDelete(day)}>
                    Delete
                  </Button>
                </div>
              </div>
              {day.notes && <p className="mt-3 whitespace-pre-line wrap-break-word">{day.notes}</p>}
              {renderDayExtras?.(day)}
            </li>
          ))}
        </ol>
      )}

      <Modal
        open={dialog !== null}
        title={dialog?.kind === 'edit' ? `Edit day ${dialog.day.dayNumber}` : 'Add a day'}
        onClose={() => setDialog(null)}
        hideCloseButton
      >
        {dialog && (
          <DayForm
            itineraryId={itineraryId}
            cities={cities}
            preferredCountryCodes={countryCodes}
            dayCount={days.length}
            day={dialog.kind === 'edit' ? dialog.day : undefined}
            onDone={() => setDialog(null)}
            onCancel={() => setDialog(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this day?"
        message={
          toDelete
            ? `Day ${toDelete.dayNumber} and everything planned on it (activities, budget, transport costs) will be deleted. Later days move up by one day.`
            : ''
        }
        confirmLabel="Delete day"
        isLoading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
