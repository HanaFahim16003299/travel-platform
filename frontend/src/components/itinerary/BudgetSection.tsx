'use client';
// Budget entries of one day: Hana Fahim
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { FormError, SelectField } from '@/components/itinerary/fields';
import { api } from '@/lib/api';
import { BUDGET_CATEGORIES, SUMMARY_CATEGORY_LABELS } from '@/lib/itinerary-constants';
import { formatMoney } from '@/lib/itinerary-format';
import { useAction } from '@/lib/use-action';
import type { BudgetCategory, BudgetEntry } from '@/types/itinerary';

interface BudgetSectionProps {
  itineraryId: string;
  dayId: string;
  entries: BudgetEntry[];
  currencies: string[];
  defaultCurrency: string;
}

type Dialog = { kind: 'add' } | { kind: 'edit'; entry: BudgetEntry } | null;

function BudgetForm({
  itineraryId,
  dayId,
  currencies,
  defaultCurrency,
  entry,
  onDone,
  onCancel,
}: Omit<BudgetSectionProps, 'entries'> & { entry?: BudgetEntry; onDone: () => void; onCancel: () => void }) {
  const { run, pending } = useAction();
  const [category, setCategory] = useState<BudgetCategory>(entry?.category ?? 'food');
  const [amount, setAmount] = useState(entry ? String(entry.amount) : '');
  const [currency, setCurrency] = useState(entry?.currency ?? defaultCurrency);
  const [amountError, setAmountError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const number = Number(amount);
    if (amount.trim() === '' || !Number.isFinite(number) || number < 0) {
      setAmountError('Enter an amount of 0 or more.');
      return;
    }
    setAmountError(undefined);
    const body = { category, amount: number, currency };
    const ok = await run(
      () =>
        entry
          ? api(`/budgets/${entry._id}`, { method: 'PATCH', json: body })
          : api(`/itineraries/${itineraryId}/days/${dayId}/budgets`, { method: 'POST', json: body }),
      { success: entry ? 'Budget entry saved' : 'Budget entry added', onError: setFormError },
    );
    if (ok) onDone();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <SelectField label="Category" value={category} onChange={(e) => setCategory(e.target.value as BudgetCategory)}>
        {BUDGET_CATEGORIES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </SelectField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} error={amountError} required />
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
          {entry ? 'Save entry' : 'Add entry'}
        </Button>
      </div>
    </form>
  );
}

export function BudgetSection(props: BudgetSectionProps) {
  const { run, pending } = useAction();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toDelete, setToDelete] = useState<BudgetEntry | null>(null);

  async function confirmDelete() {
    if (!toDelete) return;
    const ok = await run(() => api(`/budgets/${toDelete._id}`, { method: 'DELETE' }), { success: 'Budget entry deleted' });
    if (ok) setToDelete(null);
  }

  return (
    <section aria-label="Budget" className="mt-4 flex flex-col gap-3 border-t border-gray-200 pt-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-semibold">Budget</h4>
        <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'add' })}>
          Add budget entry
        </Button>
      </div>

      {props.entries.length === 0 ? (
        <p className="text-sm text-muted-500">No budget entries for this day.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {props.entries.map((entry) => (
            <li key={entry._id} className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-gray-50 px-3 py-2">
              <p>
                <span className="font-medium">{SUMMARY_CATEGORY_LABELS[entry.category]}</span>
                <span className="ml-2 text-muted-500">{formatMoney(entry.amount, entry.currency)}</span>
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" size="small" onClick={() => setDialog({ kind: 'edit', entry })}>
                  Edit
                </Button>
                <Button variant="danger" size="small" onClick={() => setToDelete(entry)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={dialog !== null}
        title={dialog?.kind === 'edit' ? 'Edit budget entry' : 'Add a budget entry'}
        onClose={() => setDialog(null)}
        hideCloseButton
      >
        {dialog && (
          <BudgetForm
            itineraryId={props.itineraryId}
            dayId={props.dayId}
            currencies={props.currencies}
            defaultCurrency={props.defaultCurrency}
            entry={dialog.kind === 'edit' ? dialog.entry : undefined}
            onDone={() => setDialog(null)}
            onCancel={() => setDialog(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this budget entry?"
        message={toDelete ? `${SUMMARY_CATEGORY_LABELS[toDelete.category]}: ${formatMoney(toDelete.amount, toDelete.currency)}` : ''}
        confirmLabel="Delete entry"
        isLoading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
