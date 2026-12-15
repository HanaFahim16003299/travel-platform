'use client';
// Task 72 (HTL-09, HTL-10): check-in/out times and cancellation tiers. Hana Tarek
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAction } from '@/lib/use-action';
import { updatePolicies } from '@/lib/hotel-moderator-api';
import type { ModeratorHotel } from '@/lib/hotel-moderator-api';

interface HotelPoliciesFormProps {
    hotel: ModeratorHotel;
    onSaved: (hotel: ModeratorHotel) => void;
}

interface TierRow {
    key: string;
    days: string;
    refund: string;
}

const MAX_TIERS = 20;
const newKey = () => crypto.randomUUID();

export function HotelPoliciesForm({ hotel, onSaved }: HotelPoliciesFormProps) {
    const { run, pending } = useAction();
    const [checkInTime, setCheckInTime] = useState(hotel.checkInTime);
    const [checkOutTime, setCheckOutTime] = useState(hotel.checkOutTime);
    const [tiers, setTiers] = useState<TierRow[]>(
        (hotel.policies?.cancellationTiers ?? []).map((t) => ({
            key: newKey(),
            days: String(t.daysBeforeCheckIn),
            refund: String(t.refundPercent),
        })),
    );
    const [error, setError] = useState('');

    const updateTier = (key: string, field: 'days' | 'refund', value: string) =>
        setTiers((rows) => rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
    const addTier = () => setTiers((rows) => [...rows, { key: newKey(), days: '', refund: '' }]);
    const removeTier = (key: string) => setTiers((rows) => rows.filter((row) => row.key !== key));

    function validate(): string {
        if (!checkInTime || !checkOutTime) return 'Enter both check-in and check-out times.';
        const seen = new Set<number>();
        for (const row of tiers) {
            const days = Number(row.days);
            const refund = Number(row.refund);
            if (row.days === '' || !Number.isInteger(days) || days < 0) return 'Days before check-in must be a whole number, 0 or more.';
            if (row.refund === '' || Number.isNaN(refund) || refund < 0 || refund > 100) return 'Refund must be between 0 and 100 %.';
            if (seen.has(days)) return `Two tiers use ${days} days. Each tier needs a different number of days.`;
            seen.add(days);
        }
        return '';
    }

    async function onSubmit(event: FormEvent) {
        event.preventDefault();
        const problem = validate();
        setError(problem);
        if (problem) return;

        const cancellationTiers = tiers
            .map((row) => ({ daysBeforeCheckIn: Number(row.days), refundPercent: Number(row.refund) }))
            .sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn);

        await run(
            async () => {
                const saved = await updatePolicies(hotel._id, { checkInTime, checkOutTime, cancellationTiers });
                onSaved({
                    ...hotel,
                    checkInTime: saved.checkInTime,
                    checkOutTime: saved.checkOutTime,
                    policies: { ...hotel.policies, cancellationTiers: saved.cancellationTiers },
                });
            },
            { success: 'Policies saved.', refresh: false },
        );
    }

    return (
        <form onSubmit={onSubmit} noValidate className="rounded-card border border-gray-200 bg-white p-4 md:p-6">
            <h3 className="text-base font-semibold text-gray-900">Policies</h3>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Input label="Check-in time" type="time" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} />
                <Input label="Check-out time" type="time" value={checkOutTime} onChange={(e) => setCheckOutTime(e.target.value)} />
            </div>

            <div className="mt-6">
                <h4 className="text-sm font-semibold text-gray-900">Cancellation tiers</h4>
                <p className="mt-1 text-sm text-muted-500">
                    Example: 7 days → 100 % means a guest who cancels 7 or more days before check-in gets a full refund.
                    With no tiers, cancellations are not refunded.
                </p>

                <ul className="mt-3 space-y-3">
                    {tiers.map((row) => (
                        <li key={row.key} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
                            <Input
                                label="Days before check-in"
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

            {error && (
                <p role="alert" className="mt-4 text-sm text-danger-600">
                    {error}
                </p>
            )}

            <div className="mt-6 flex justify-end">
                <Button type="submit" isLoading={pending}>Save policies</Button>
            </div>
        </form>
    );
}