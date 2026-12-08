// Input component: Mohamed Hesham
import { useId, type ComponentProps } from 'react';

interface InputProps extends ComponentProps<'input'> {
  label: string;
  error?: string;
  hint?: string;
}

const baseClasses =
  'h-10 w-full rounded-card border bg-white px-3 text-gray-900 ' +
  'focus:outline-2 focus:outline-offset-1 disabled:opacity-50';

export function Input({ label, error, hint, id, className = '', ...rest }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const stateClasses = error
    ? 'border-danger-600 focus:outline-danger-600'
    : 'border-gray-300 focus:outline-primary-600';

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>

      <input
        id={inputId}
        className={`${baseClasses} ${stateClasses} ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />

      {hint && !error && <p className="text-sm text-muted-500">{hint}</p>}

      {error && (
        <p id={errorId} className="text-sm text-danger-600">
          {error}
        </p>
      )}
    </div>
  );
}
