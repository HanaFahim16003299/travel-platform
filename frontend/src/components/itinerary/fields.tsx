// Form fields for the itinerary pages: Hana Fahim
// Same look as the shared Input. They stay here until the shared widgets (S1) are merged.
import { useId, type ComponentProps } from 'react';

const controlClasses =
  'w-full rounded-card border bg-white px-3 text-gray-900 focus:outline-2 focus:outline-offset-1 disabled:opacity-50';

function stateClasses(error?: string) {
  return error
    ? 'border-danger-600 focus:outline-danger-600'
    : 'border-gray-300 focus:outline-primary-600';
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
}

function FieldShell({
  id,
  label,
  error,
  hint,
  children,
}: FieldProps & { id: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-sm text-muted-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  error,
  hint,
  id,
  className = '',
  children,
  ...rest
}: FieldProps & ComponentProps<'select'>) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <FieldShell id={selectId} label={label} error={error} hint={hint}>
      <select
        id={selectId}
        className={`h-10 ${controlClasses} ${stateClasses(error)} ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${selectId}-error` : undefined}
        {...rest}
      >
        {children}
      </select>
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  id,
  className = '',
  ...rest
}: FieldProps & ComponentProps<'textarea'>) {
  const generatedId = useId();
  const areaId = id ?? generatedId;
  return (
    <FieldShell id={areaId} label={label} error={error} hint={hint}>
      <textarea
        id={areaId}
        rows={3}
        className={`py-2 ${controlClasses} ${stateClasses(error)} ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${areaId}-error` : undefined}
        {...rest}
      />
    </FieldShell>
  );
}

// A message from the server, shown at the bottom of a form.
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-card bg-red-50 px-3 py-2 text-sm text-danger-700">
      {message}
    </p>
  );
}
