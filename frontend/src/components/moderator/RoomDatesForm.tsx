'use client';
// Tasks 74 + 78 (HTL-04, HTL-05, HTL-06): open, block, unblock or remove a room's nights. Hana Tarek
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAction } from '@/lib/use-action';
import { changeNights, openNights } from '@/lib/hotel-moderator-api';
import type { NightAction, Room } from '@/lib/hotel-moderator-api';

const MAX_NIGHTS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

type Action = 'OPEN' | NightAction;

const ACTIONS: Record<Action, { label: string; done: string; confirm?: string }> = {
  OPEN: { label: 'Open nights', done: 'opened' },
  BLOCK: {
    label: 'Block',
    done: 'blocked',
    confirm: 'Guests will not be able to book these nights until you unblock them.',
  },
  UNBLOCK: { label: 'Unblock', done: 'unblocked' },
  REMOVE: {
    label: 'Remove',
    done: 'removed',
    confirm: 'These nights will be deleted and can no longer be booked. Open them again if you need them later.',
  },
};

// Today as "YYYY-MM-DD" in the user's own time zone.
const today = () => new Date().toLocaleDateString('en-CA');

interface RoomDatesFormProps {
  hotelId: string;
  room: Room;
  onClose: () => void;
}

export function RoomDatesForm({ hotelId, room, onClose }: RoomDatesFormProps) {
  const { run, pending } = useAction();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [toConfirm, setToConfirm] = useState<Action | null>(null);

  function validate(): string {
    if (!startDate || !endDate) return 'Choose both dates.';
    if (startDate < today()) return 'The first night cannot be in the past.';
    if (endDate <= startDate) return 'The end date must be after the first night.';
    const nights = (Date.parse(endDate) - Date.parse(startDate)) / DAY_MS;
    if (nights > MAX_NIGHTS) return `Choose at most ${MAX_NIGHTS} nights at a time.`;
    return '';
  }

  function choose(action: Action) {
    setResult('');
    const problem = validate();
    setError(problem);
    if (problem) return;
    if (ACTIONS[action].confirm) {
      setToConfirm(action);
      return;
    }
    void submit(action);
  }

  async function submit(action: Action) {
    setToConfirm(null);
    const range = { startDate, endDate };
    await run(
      async () => {
        let count: number;
        if (action === 'OPEN') {
          count = (await openNights(hotelId, room._id, range)).created;
        } else {
          const answer = await changeNights(hotelId, room._id, range, action);
          count = answer.modified ?? answer.removed ?? answer.requested;
        }
        setResult(`${count} ${count === 1 ? 'night' : 'nights'} ${ACTIONS[action].done}.`);
      },
      { onError: setError, refresh: false },
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-500">
        Room <span className="font-medium text-gray-900">{room.name}</span>. The end date works like a check-out day:
        choosing 1 to 4 December changes the nights of 1, 2 and 3 December.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="First night"
          type="date"
          min={today()}
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <Input
          label="End date (check-out day)"
          type="date"
          min={startDate || today()}
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
      </div>

      {toConfirm ? (
        <div role="alertdialog" aria-label={`Confirm ${ACTIONS[toConfirm].label}`} className="rounded-card border border-danger-600/30 bg-red-50 p-4">
          <p className="text-sm font-medium text-gray-900">{ACTIONS[toConfirm].label} these nights?</p>
          <p className="mt-1 text-sm text-gray-700">{ACTIONS[toConfirm].confirm}</p>
          <div className="mt-3 flex justify-end gap-2">
            <Button size="small" variant="secondary" onClick={() => setToConfirm(null)}>
              Cancel
            </Button>
            <Button size="small" variant="danger" isLoading={pending} onClick={() => void submit(toConfirm)}>
              Yes, {ACTIONS[toConfirm].label.toLowerCase()}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => choose('OPEN')} isLoading={pending}>
            Open nights
          </Button>
          <Button variant="secondary" onClick={() => choose('BLOCK')} disabled={pending}>
            Block
          </Button>
          <Button variant="secondary" onClick={() => choose('UNBLOCK')} disabled={pending}>
            Unblock
          </Button>
          <Button variant="danger" onClick={() => choose('REMOVE')} disabled={pending}>
            Remove
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger-600">
          {error}
        </p>
      )}
      {result && (
        <p role="status" className="text-sm font-medium text-primary-700">
          ✓ {result}
        </p>
      )}

      <div className="flex justify-end border-t border-gray-200 pt-4">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Close
        </Button>
      </div>
    </div>
  );
}