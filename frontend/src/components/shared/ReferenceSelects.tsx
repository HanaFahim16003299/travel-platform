'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { Paginated } from '@/lib/api';

export interface CountryOption {
  _id: string;
  name: string;
  code: string;
  currency?: string;
}

export interface CityOption {
  _id: string;
  name: string;
  countryId: string;
}

export interface AirportOption {
  _id: string;
  iataCode: string;
  name: string;
  cityId?: string;
  countryId?: string;
  timeZone: string;
}

interface BaseSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
}

const selectClasses =
  'h-10 w-full rounded-card border bg-white px-3 text-gray-900 focus:outline-2 focus:outline-offset-1 disabled:opacity-50';

function SelectField({
  label,
  value,
  onChange,
  placeholder = 'Select...',
  error,
  disabled,
  required,
  options,
  loading,
}: BaseSelectProps & {
  options: { value: string; label: string }[];
  loading?: boolean;
}) {
  const id = useId();
  const stateClass = error
    ? 'border-danger-600 focus:outline-danger-600'
    : 'border-gray-300 focus:outline-primary-600';

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || loading}
        required={required}
        aria-invalid={error ? true : undefined}
        className={`${selectClasses} ${stateClass}`}
      >
        <option value="">{loading ? 'Loading...' : placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-danger-600">{error}</p>}
    </div>
  );
}

export function CountrySelect(props: BaseSelectProps) {
  const [items, setItems] = useState<CountryOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api<Paginated<CountryOption>>('/countries?limit=100')
      .then((res) => {
        if (active) setItems(res.data ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SelectField
      {...props}
      loading={loading}
      placeholder={props.placeholder ?? 'Select country'}
      options={items.map((c) => ({ value: c.code, label: `${c.name} (${c.code})` }))}
    />
  );
}

export function CitySelect({
  countryCode,
  ...props
}: BaseSelectProps & { countryCode?: string }) {
  const [items, setItems] = useState<CityOption[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const currentKey = countryCode ?? '__all__';

  useEffect(() => {
    let active = true;
    const query = countryCode
      ? `?countryCode=${encodeURIComponent(countryCode)}&limit=100`
      : '?limit=100';
    api<Paginated<CityOption>>(`/cities${query}`)
      .then((res) => {
        if (active) setItems(res.data ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadedKey(currentKey);
      });
    return () => {
      active = false;
    };
  }, [countryCode, currentKey]);

  return (
    <SelectField
      {...props}
      loading={loadedKey !== currentKey}
      placeholder={props.placeholder ?? 'Select city'}
      options={items.map((c) => ({ value: c._id, label: c.name }))}
    />
  );
}

export function CurrencySelect(props: BaseSelectProps) {
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api<{ data: string[] }>('/currencies')
      .then((res) => {
        if (active) setCurrencies(res.data ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <SelectField
      {...props}
      loading={loading}
      placeholder={props.placeholder ?? 'Select currency'}
      options={currencies.map((code) => ({ value: code, label: code }))}
    />
  );
}

interface AirportAutocompleteProps {
  label?: string;
  value: string;
  onSelect: (airport: AirportOption) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
}

export function AirportAutocomplete({
  label = 'Airport',
  value,
  onSelect,
  placeholder = 'Search IATA code, city, or airport name...',
  error,
  required,
}: AirportAutocompleteProps) {
  const id = useId();
  const listboxId = `${id}-listbox`;
  const [query, setQuery] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [results, setResults] = useState<AirportOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!value) return;
    let active = true;
    api<AirportOption>(`/airports/${encodeURIComponent(value)}`)
      .then((airport) => {
        if (active) setSelectedLabel(`${airport.iataCode} — ${airport.name}`);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const q = query.trim() ? `?q=${encodeURIComponent(query.trim())}&limit=10` : '?limit=10';
      api<Paginated<AirportOption>>(`/airports${q}`)
        .then((res) => {
          if (active) setResults(res.data ?? []);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  const inputValue = open ? query : (value ? selectedLabel : '') || query;

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-danger-600">*</span>}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        value={inputValue}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        className={`${selectClasses} ${
          error ? 'border-danger-600 focus:outline-danger-600' : 'border-gray-300 focus:outline-primary-600'
        }`}
      />
      {open && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-auto rounded-card border border-gray-200 bg-white shadow-lg"
        >
          {loading ? (
            <li className="px-3 py-2 text-sm text-muted-500">Searching airports...</li>
          ) : results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-500">No airports found</li>
          ) : (
            results.map((airport) => (
              <li key={airport._id} role="option" aria-selected={airport._id === value}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-primary-50"
                  onClick={() => {
                    onSelect(airport);
                    setSelectedLabel(`${airport.iataCode} — ${airport.name}`);
                    setQuery('');
                    setOpen(false);
                  }}
                >
                  <span className="font-medium text-gray-900">
                    {airport.iataCode} — {airport.name}
                  </span>
                  <span className="text-xs text-muted-500">{airport.timeZone}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
      {error && <p className="text-sm text-danger-600">{error}</p>}
    </div>
  );
}
