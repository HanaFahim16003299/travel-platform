'use client';
// Transport costs between cities, on one day: Hana Fahim
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { FormError, SelectField } from '@/components/itinerary/fields';
import { api } from '@/lib/api';
import { cityLabel, formatMoney } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';
import type { City, TransportCost } from '@/types/itinerary';

interface TransportSectionProps {
  itineraryId: string;
  dayId: string;
  costs: TransportCost[];
  cities: City[];
  cityNames: Map<string, string>;
  // The city of this day, offered first as the place the trip goes from or to.
  dayCityId: string;
  currencies: string[];
  defaultCurrency: string;
}

type Dialog = { kind: 'add' } | { kind: 'edit'; cost: TransportCost } | null;

const MODE_MAX = 50;

function TransportForm({
  itineraryId,
  dayId,
  cities,
  dayCityId,
  currencies,
  defaultCurrency,
  cost,
  onDone,
  onCancel,
}: Pick<TransportSectionProps, 'itineraryId' | 'dayId' | 'cities' | 'dayCityId' | 'currencies' | 'defaultCurrency'> & {
  cost?: TransportCost;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { run, pending } = useAction();
  const [mode, setMode] = useState(cost?.mode ?? '');
  const [fromCityId, setFromCityId] = useState(cost?.fromCityId ?? dayCityId);
  const [toCityId, setToCityId] = useState(cost?.toCityId ?? '');
  const [amount, setAmount] = useState(cost ? String(cost.amount) : '');
  const [currency, setCurrency] = useState(cost?.currency ?? defaultCurrency);
  const [errors, setErrors] = useState<{ mode?: string; to?: string; amount?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found: typeof errors = {};
    if (!mode.trim()) found.mode = 'Enter how you travel, for example Train.';
    if (!toCityId) found.to = 'Choose the city you travel to.';
    else if (toCityId === fromCityId) found.to = 'Choose a different city from the one you leave.';
    const number = Number(amount);
    if (amount.trim() === '' || !Number.isFinite(number) || number < 0) found.amount = 'Enter an amount of 0 or more.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = { mode: mode.trim(), fromCityId, toCityId, amount: number, currency };
    const ok = await run(
      () =>
        cost
          ? api(`/transport-costs/${cost._id}`, { method: 'PATCH', json: body })
          : api(`/itineraries/${itineraryId}/transport-costs`, { method: 'POST', json: { ...body, dayId } }),
      { success: cost ? 'Transport cost saved' : 'Transport cost added', onError: setFormError },
    );
    if (ok) onDone();
  }

  const cityOptions = cities.map((city) => (
    <option key={city._id} value={city._id}>
      {city.name} ({city.countryCode})
    </option>
  ));

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input label="How do you travel?" value={mode} onChange={(e) => setMode(e.target.value)} maxLength={MODE_MAX} error={errors.mode} required hint="For example Train, Flight, Bus or Car." />
      <SelectField label="From" value={fromCityId} onChange={(e) => setFromCityId(e.target.value)}>
        {cityOptions}
      </SelectField>
      <SelectField label="To" value={toCityId} onChange={(e) => setToCityId(e.target.value)} error={errors.to} required>
        <option value="">Choose a city</option>
        {cityOptions}
      </SelectField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} error={errors.amount} required />
        <SelectField label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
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
          {cost ? 'Save transport' : 'Add transport'}
        </Button>
      </div>
    </form>
  );
}

export function TransportSection(props: TransportSectionProps) {
  const { run, pending } = useAction();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toDelete, setToDelete] = useState<TransportCost | null>(null);

  async function confirmDelete() {
    if (!toDelete) return;
    const ok = await run(() => api(`/transport-costs/${toDelete._id}`, { method: 'DELETE' }), { success: 'Transport cost deleted' });
    if (ok) setToDelete(null);
  }

  return (
    <section aria-label="Transport between cities" className="mt-4 flex flex-col gap-3 border-t border-gray-200 pt-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold">Transport between cities</h4>
        <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'add' })}>
          Add transport
        </Button>
      </div>

      {props.costs.length === 0 ? (
        <p className="text-sm text-muted-500">No transport costs for this day.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {props.costs.map((cost) => (
            <li key={cost._id} className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-gray-50 px-3 py-2">
              <p className="wrap-break-word">
                <span className="font-medium">{cost.mode}</span>
                <span className="ml-2 text-muted-500">
                  {cityLabel(props.cityNames, cost.fromCityId)} → {cityLabel(props.cityNames, cost.toCityId)} ·{' '}
                  {formatMoney(cost.amount, cost.currency)}
                </span>
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'edit', cost })}>
                  Edit
                </Button>
                <Button variant="danger" size="small" onClick={() => setToDelete(cost)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={dialog !== null}
        title={dialog?.kind === 'edit' ? 'Edit transport cost' : 'Add a transport cost'}
        onClose={() => setDialog(null)}
        hideCloseButton
      >
        {dialog && (
          <TransportForm
            itineraryId={props.itineraryId}
            dayId={props.dayId}
            cities={props.cities}
            dayCityId={props.dayCityId}
            currencies={props.currencies}
            defaultCurrency={props.defaultCurrency}
            cost={dialog.kind === 'edit' ? dialog.cost : undefined}
            onDone={() => setDialog(null)}
            onCancel={() => setDialog(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this transport cost?"
        message={toDelete ? `${toDelete.mode}: ${formatMoney(toDelete.amount, toDelete.currency)}` : ''}
        confirmLabel="Delete transport"
        isLoading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
