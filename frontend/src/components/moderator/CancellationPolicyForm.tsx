'use client';
// Task 81 (FLT-09): how much a passenger gets back when cancelling. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PLATFORM_CURRENCY } from '@/lib/hotel-bookings';
import { useAction } from '@/lib/use-action';
import { updateCancellationPolicy } from '@/lib/airline-moderator-api';
import type { ModeratorAirline } from '@/lib/airline-moderator-api';

interface CancellationPolicyFormProps {
  airline: ModeratorAirline;
  onSaved: (airline: ModeratorAirline) => void;
}

type Mode = 'simple' | 'tiers';
interface TierRow {
  key: string;
  days: string;
  refund: string;
}

const MAX_TIERS = 20;
const newKey = () => crypto.randomUUID();

export function CancellationPolicyForm({ airline, onSaved }: CancellationPolicyFormProps) {
  const { run, pending } = useAction();
  const policy = airline.cancellationPolicy;

  // Tiers, when there are any, decide the refund on their own (see refund-rules.ts).
  const [mode, setMode] = useState<Mode>(policy.tiers.length > 0 ? 'tiers' : 'simple');
  const [refundable, setRefundable] = useState(policy.refundable);
  const [deadlineHours, setDeadlineHours] = useState(String(policy.cancellationDeadlineHours));
  const [refundPercentage, setRefundPercentage] = useState(String(policy.refundPercentage));
  const [fee, setFee] = useState(String(policy.cancellationFee));
  const [tiers, setTiers] = useState<TierRow[]>(
    policy.tiers.map((t) => ({ key: newKey(), days: String(t.daysBefore), refund: String(t.refundPercent) })),
  );
  const [error, setError] = useState('');

  const updateTier = (key: string, field: 'days' | 'refund', value: string) =>
    setTiers((rows) => rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
  const addTier = () => setTiers((rows) => [...rows, { key: newKey(), days: '', refund: '' }]);
  const removeTier = (key: string) => setTiers((rows) => rows.filter((row) => row.key !== key));

  function validate(): string {
    if (mode === 'tiers') {
      if (tiers.length === 0) return 'Add at least one tier, or choose the simple rule.';
      const seen = new Set<number>();
      for (const row of tiers) {
        const days = Number(row.days);
        const refund = Number(row.refund);
        if (row.days === '' || !Number.isInteger(days) || days < 0) return 'Days before departure must be a whole number, 0 or more.';
        if (row.refund === '' || Number.isNaN(refund) || refund < 0 || refund > 100) return 'Refund must be between 0 and 100 %.';
        if (seen.has(days)) return `Two tiers use ${days} days. Each tier needs a different number of days.`;
        seen.add(days);
      }
      return '';
    }
    if (!refundable) return '';
    const hours = Number(deadlineHours);
    const percent = Number(refundPercentage);
    const money = Number(fee);
    if (deadlineHours === '' || Number.isNaN(hours) || hours < 0) return 'The deadline must be 0 hours or more.';
    if (refundPercentage === '' || Number.isNaN(percent) || percent < 0 || percent > 100) return 'The refund must be between 0 and 100 %.';
    if (fee === '' || Number.isNaN(money) || money < 0) return 'The fee must be 0 or more.';
    return '';
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    const input =
      mode === 'tiers'
        ? {
            refundable: true,
            tiers: tiers
              .map((row) => ({ daysBefore: Number(row.days), refundPercent: Number(row.refund) }))
              .sort((a, b) => b.daysBefore - a.daysBefore),
          }
        : {
            refundable,
            cancellationDeadlineHours: refundable ? Number(deadlineHours) : 0,
            refundPercentage: refundable ? Number(refundPercentage) : 0,
            cancellationFee: refundable ? Number(fee) : 0,
            tiers: [],
          };

    await run(async () => onSaved(await updateCancellationPolicy(airline._id, input)), {
      success: 'Cancellation policy saved.',
      onError: setError,
      refresh: false,
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
      <h3 className="text-base font-semibold text-gray-900">Cancellation policy</h3>
      <p className="mt-1 text-sm text-muted-500">How much a passenger gets back when they cancel a booking.</p>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-gray-900">How are refunds calculated?</legend>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="refund-mode" checked={mode === 'simple'} onChange={() => setMode('simple')} />
            One simple rule
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="refund-mode" checked={mode === 'tiers'} onChange={() => setMode('tiers')} />
            Tiers by days before departure
          </label>
        </div>
      </fieldset>

      {mode === 'simple' ? (
        <div className="mt-4 space-y-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={refundable} onChange={(e) => setRefundable(e.target.checked)} />
            Tickets are refundable
          </label>
          {refundable ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="No refund in the last … hours"
                type="number"
                min={0}
                value={deadlineHours}
                onChange={(e) => setDeadlineHours(e.target.value)}
              />
              <Input
                label="Refund (%)"
                type="number"
                min={0}
                max={100}
                value={refundPercentage}
                onChange={(e) => setRefundPercentage(e.target.value)}
              />
              <Input
                label={`Cancellation fee (${PLATFORM_CURRENCY})`}
                type="number"
                min={0}
                step="0.01"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-500">Passengers who cancel get no money back.</p>
          )}
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm text-muted-500">
            Example: 14 days → 100 % and 3 days → 50 %. Cancelling 5 days before departure gives 50 %; less than 3 days
            gives nothing. No fee is taken with tiers.
          </p>
          <ul className="mt-3 space-y-3">
            {tiers.map((row) => (
              <li key={row.key} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <Input
                  label="Days before departure"
                  type="number"
                  min={0}
                  value={row.days}
                  onChange={(e) => updateTier(row.key, 'days', e.target.value)}
                />
                <Input
                  label="Refund %"
                  type="number"
                  min={0}
                  max={100}
                  value={row.refund}
                  onChange={(e) => updateTier(row.key, 'refund', e.target.value)}
                />
                <Button type="button" variant="secondary" onClick={() => removeTier(row.key)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
          {tiers.length < MAX_TIERS && (
            <Button type="button" variant="ghost" className="mt-3" onClick={addTier}>
              + Add tier
            </Button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger-600">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end">
        <Button type="submit" isLoading={pending}>Save cancellation policy</Button>
      </div>
    </form>
  );
}