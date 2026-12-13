// Flight passenger picker: Mohamed Elhamy (FL1)
'use client';

import { Button } from '@/components/ui/Button';

export interface PassengerPickerProps {
  adults: number;
  children?: number;
  childCount?: number;
  infants: number;
  onChange: (passengers: { adults: number; children: number; infants: number }) => void;
  adultError?: string;
  totalError?: string;
  infantError?: string;
}

interface CounterProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Counter({ label, value, min, max, onChange }: CounterProps) {
  const decreaseId = `${label.toLowerCase()}-decrease`;
  const increaseId = `${label.toLowerCase()}-increase`;

  return (
    <div className="flex items-center justify-between gap-3 rounded-card border border-gray-200 px-3 py-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2" role="group" aria-label={label}>
        <Button
          id={decreaseId}
          type="button"
          variant="secondary"
          size="small"
          disabled={value <= min}
          aria-label={`Decrease ${label.toLowerCase()}`}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          -
        </Button>
        <output className="w-6 text-center text-sm font-semibold" aria-live="polite">
          {value}
        </output>
        <Button
          id={increaseId}
          type="button"
          variant="secondary"
          size="small"
          disabled={value >= max}
          aria-label={`Increase ${label.toLowerCase()}`}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </Button>
      </div>
    </div>
  );
}

export function PassengerPicker({
  adults,
  children,
  childCount,
  infants,
  onChange,
  adultError,
  totalError,
  infantError,
}: PassengerPickerProps) {
  const childPassengers = childCount ?? children ?? 0;
  const setAdults = (value: number) => {
    onChange({ adults: value, children: childPassengers, infants: Math.min(infants, value) });
  };

  const setChildren = (value: number) => onChange({ adults, children: value, infants });
  const setInfants = (value: number) => onChange({ adults, children: childPassengers, infants: value });

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Passengers</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        <Counter label="Adults" value={adults} min={0} max={9} onChange={setAdults} />
        <Counter label="Children" value={childPassengers} min={0} max={8} onChange={setChildren} />
        <Counter label="Infants" value={infants} min={0} max={adults} onChange={setInfants} />
      </div>
      {adultError && <p className="text-sm text-danger-600">{adultError}</p>}
      {infantError && <p className="text-sm text-danger-600">{infantError}</p>}
      {totalError && <p className="text-sm text-danger-600">{totalError}</p>}
    </fieldset>
  );
}
