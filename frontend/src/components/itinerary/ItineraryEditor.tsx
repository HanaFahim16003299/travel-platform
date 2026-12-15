'use client';
// Itinerary detail: details, visibility, delete, city groups and days: Hana Fahim
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { TextLink } from '@/components/ui/TextLink';
import { BudgetSummaryPanel } from '@/components/itinerary/BudgetSummaryPanel';
import { CityGroups } from '@/components/itinerary/CityGroups';
import { DayExtras } from '@/components/itinerary/DayExtras';
import { DayList } from '@/components/itinerary/DayList';
import { ItineraryForm } from '@/components/itinerary/ItineraryForm';
import { VisibilityBadge } from '@/components/itinerary/VisibilityBadge';
import { api } from '@/lib/api';
import { downloadFile } from '@/lib/download-file';
import { cityNameMap, formatDateRange } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import { useAction } from '@/lib/use-action';
import type { BudgetSummary, City, Country, ItineraryDetail } from '@/types/itinerary';

interface ItineraryEditorProps {
  itinerary: ItineraryDetail;
  summary: BudgetSummary | null;
  countries: Country[];
  cities: City[];
  currencies: string[];
}

export function ItineraryEditor({ itinerary, summary, countries, cities, currencies }: ItineraryEditorProps) {
  const router = useRouter();
  const { run, pending } = useAction();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  const cityNames = cityNameMap(cities);
  const countryNames = countries.filter((country) => itinerary.countryIds.includes(country._id));
  const isPublic = itinerary.visibility === 'public';
  // New amounts start in the traveller's own currency (the one the budget is shown in).
  const defaultCurrency = summary?.currency ?? currencies[0] ?? 'USD';

  function setVisibility(visibility: 'public' | 'private') {
    return run(() => api(`/itineraries/${itinerary._id}`, { method: 'PATCH', json: { visibility } }), {
      success: visibility === 'public' ? 'Itinerary is now public' : 'Itinerary is now private',
    });
  }

  async function publish() {
    const ok = await setVisibility('public');
    if (ok) setConfirmingPublish(false);
  }

  async function remove() {
    const ok = await run(() => api(`/itineraries/${itinerary._id}`, { method: 'DELETE' }), {
      success: 'Itinerary deleted',
      refresh: false,
    });
    if (ok) router.push('/itineraries');
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-10">
      <TextLink href="/itineraries" className="w-fit">
        ← My itineraries
      </TextLink>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="min-w-0 text-3xl font-bold wrap-break-word">{itinerary.title}</h1>
          <VisibilityBadge visibility={itinerary.visibility} />
        </div>
        <p className="text-muted-500">
          {formatDateRange(itinerary)} · {pluralize(itinerary.dayCount, 'day')}
          {countryNames.length > 0 && ` · ${countryNames.map((country) => country.name).join(', ')}`}
        </p>
        {itinerary.hidden && (
          <p role="status" className="rounded-card bg-red-50 px-3 py-2 text-sm text-danger-700">
            An administrator has hidden this itinerary from other travellers.
          </p>
        )}
        {itinerary.description && <p className="whitespace-pre-line wrap-break-word">{itinerary.description}</p>}

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Edit details
          </Button>
          {isPublic ? (
            <Button variant="secondary" isLoading={pending} onClick={() => setVisibility('private')}>
              Make private
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setConfirmingPublish(true)}>
              Make public
            </Button>
          )}
          <Button
            variant="secondary"
            isLoading={pending}
            onClick={() =>
              run(() => downloadFile(`/api/itineraries/${itinerary._id}/pdf`, 'itinerary.pdf'), {
                refresh: false,
                success: 'PDF downloaded',
              })
            }
          >
            Download PDF
          </Button>
          <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
            Delete itinerary
          </Button>
        </div>
      </header>

      <CityGroups groups={itinerary.cityGroups} cityNames={cityNames} summary={summary} />

      <BudgetSummaryPanel summary={summary} />

      <DayList
        itineraryId={itinerary._id}
        days={itinerary.days}
        cities={cities}
        cityNames={cityNames}
        countryCodes={countryNames.map((country) => country.code)}
        renderDayExtras={(day) => (
          <DayExtras
            itinerary={itinerary}
            day={day}
            cities={cities}
            cityNames={cityNames}
            currencies={currencies}
            defaultCurrency={defaultCurrency}
          />
        )}
      />

      <Modal open={editing} title="Edit itinerary" onClose={() => setEditing(false)} hideCloseButton>
        {editing && (
          <ItineraryForm
            countries={countries}
            itinerary={itinerary}
            onDone={() => setEditing(false)}
            onCancel={() => setEditing(false)}
          />
        )}
      </Modal>

      <Modal open={confirmingPublish} title="Make this itinerary public?" onClose={() => setConfirmingPublish(false)} hideCloseButton>
        <p className="text-muted-500">
          Anyone, even without an account, will be able to find it, read it and copy it. You can make it private again at any time.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmingPublish(false)}>
            Cancel
          </Button>
          <Button isLoading={pending} onClick={publish}>
            Make public
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this itinerary?"
        message="The itinerary, its days, activities and budget will be deleted for good. Copies other travellers made are not affected."
        confirmLabel="Delete itinerary"
        isLoading={pending}
        onConfirm={remove}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}
