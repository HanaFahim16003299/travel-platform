'use client';
// Activities of one day: Hana Fahim
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { ActivityForm } from '@/components/itinerary/ActivityForm';
import { ActivityImages } from '@/components/itinerary/ActivityImages';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';
import type { Activity } from '@/types/itinerary';

interface ActivitiesSectionProps {
  itineraryId: string;
  dayId: string;
  activities: Activity[];
  currencies: string[];
  defaultCurrency: string;
}

type Dialog = { kind: 'add' } | { kind: 'edit'; activity: Activity } | null;

export function ActivitiesSection({ itineraryId, dayId, activities, currencies, defaultCurrency }: ActivitiesSectionProps) {
  const { run, pending } = useAction();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toDelete, setToDelete] = useState<Activity | null>(null);
  // Activities with a time come first, in time order; the others keep the order they were added in.
  const sorted = [...activities].sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));

  async function confirmDelete() {
    if (!toDelete) return;
    const ok = await run(() => api(`/activities/${toDelete._id}`, { method: 'DELETE' }), { success: 'Activity deleted' });
    if (ok) setToDelete(null);
  }

  return (
    <section aria-label="Activities" className="mt-4 flex flex-col gap-3 border-t border-gray-200 pt-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold">Activities</h4>
        <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'add' })}>
          Add activity
        </Button>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-muted-500">No activities planned for this day.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((activity) => (
            <li key={activity._id} className="flex flex-col gap-2 rounded-card bg-gray-50 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium wrap-break-word">
                    {activity.time && <span className="mr-2 text-muted-500">{activity.time}</span>}
                    {activity.name}
                  </p>
                  {activity.cost !== undefined && activity.currency && (
                    <p className="text-sm text-muted-500">{formatMoney(activity.cost, activity.currency)}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'edit', activity })}>
                    Edit
                  </Button>
                  <Button variant="danger" size="small" onClick={() => setToDelete(activity)}>
                    Delete
                  </Button>
                </div>
              </div>
              <p className="whitespace-pre-line text-sm wrap-break-word">{activity.description}</p>
              <ActivityImages activity={activity} />
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={dialog !== null}
        title={dialog?.kind === 'edit' ? 'Edit activity' : 'Add an activity'}
        onClose={() => setDialog(null)}
        hideCloseButton
      >
        {dialog && (
          <ActivityForm
            itineraryId={itineraryId}
            dayId={dayId}
            currencies={currencies}
            defaultCurrency={defaultCurrency}
            activity={dialog.kind === 'edit' ? dialog.activity : undefined}
            onDone={() => setDialog(null)}
            onCancel={() => setDialog(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this activity?"
        message={toDelete ? `"${toDelete.name}" and its photos will be deleted.` : ''}
        confirmLabel="Delete activity"
        isLoading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
