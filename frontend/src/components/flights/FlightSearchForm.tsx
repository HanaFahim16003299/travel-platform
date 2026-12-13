// Flight search form: Mohamed Elhamy (FL1)
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AirportAutocomplete, type AirportOption } from '@/components/shared/ReferenceSelects';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PassengerPicker } from '@/components/flights/PassengerPicker';
import { buildSearchHref } from '@/lib/flights';
import type { Airport, CabinClass, FlightSort, SortOrder } from '@/types/flight';

export interface FlightSearchValues {
  from?: string;
  to?: string;
  date?: string;
  returnDate?: string;
  cabin?: CabinClass | '';
  adults?: number;
  children?: number;
  infants?: number;
  minPrice?: number | string;
  maxPrice?: number | string;
  sortBy?: FlightSort;
  order?: SortOrder;
}

interface FlightSearchFormProps {
  initialValues?: FlightSearchValues;
  departureAirport?: Airport | null;
  arrivalAirport?: Airport | null;
  fromAirport?: Airport | null;
  toAirport?: Airport | null;
}

interface SearchErrors {
  route?: string;
  returnDate?: string;
  adults?: string;
  infants?: string;
  passengers?: string;
  price?: string;
}

const selectClasses =
  'h-10 w-full rounded-card border border-gray-300 bg-white px-3 text-gray-900 focus:outline-2 focus:outline-offset-1 focus:outline-primary-600';

export function FlightSearchForm({
  initialValues = {},
  departureAirport,
  arrivalAirport,
  fromAirport,
  toAirport,
}: FlightSearchFormProps) {
  const router = useRouter();
  const initialFrom = initialValues.from ?? departureAirport?._id ?? fromAirport?._id ?? '';
  const initialTo = initialValues.to ?? arrivalAirport?._id ?? toAirport?._id ?? '';
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialValues.date ?? '');
  const [returnDate, setReturnDate] = useState(initialValues.returnDate ?? '');
  const [roundTrip, setRoundTrip] = useState(Boolean(initialValues.returnDate));
  const [cabin, setCabin] = useState<CabinClass | ''>(initialValues.cabin ?? '');
  const [adults, setAdults] = useState(initialValues.adults ?? 1);
  const [children, setChildren] = useState(initialValues.children ?? 0);
  const [infants, setInfants] = useState(initialValues.infants ?? 0);
  const [minPrice, setMinPrice] = useState(
    initialValues.minPrice === undefined ? '' : String(initialValues.minPrice),
  );
  const [maxPrice, setMaxPrice] = useState(
    initialValues.maxPrice === undefined ? '' : String(initialValues.maxPrice),
  );
  const [sortBy, setSortBy] = useState<FlightSort>(initialValues.sortBy ?? 'departureTime');
  const [order, setOrder] = useState<SortOrder>(initialValues.order ?? 'asc');
  const [errors, setErrors] = useState<SearchErrors>({});

  const swapAirports = () => {
    setFrom(to);
    setTo(from);
  };

  const clearForm = () => {
    setFrom('');
    setTo('');
    setDate('');
    setReturnDate('');
    setRoundTrip(false);
    setCabin('');
    setAdults(1);
    setChildren(0);
    setInfants(0);
    setMinPrice('');
    setMaxPrice('');
    setSortBy('departureTime');
    setOrder('asc');
    setErrors({});
    router.push('/flights');
  };

  const validate = (): SearchErrors => {
    const next: SearchErrors = {};
    if (!from || !to) {
      next.route = 'Choose both a departure and arrival airport.';
    } else if (from === to) {
      next.route = 'Departure and arrival airports must be different.';
    }

    if (returnDate && date && returnDate < date) {
      next.returnDate = 'Return date cannot be before the departure date.';
    }
    if (adults < 1) next.adults = 'At least one adult is required.';
    if (infants > adults) next.infants = 'Infants cannot exceed the number of adults.';

    const total = adults + children + infants;
    if (total > 9) next.passengers = 'The total passenger count cannot exceed 9.';

    const minimum = minPrice === '' ? null : Number(minPrice);
    const maximum = maxPrice === '' ? null : Number(maxPrice);
    if (
      (minimum !== null && (!Number.isFinite(minimum) || minimum < 0)) ||
      (maximum !== null && (!Number.isFinite(maximum) || maximum < 0))
    ) {
      next.price = 'Prices must be valid non-negative numbers.';
    } else if (minimum !== null && maximum !== null && minimum > maximum) {
      next.price = 'Minimum price cannot be above maximum price.';
    }

    return next;
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const nextErrors = validate();
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;

        router.push(buildSearchHref({
          from,
          to,
          date,
          returnDate,
          cabin,
          adults,
          children,
          infants,
          minPrice,
          maxPrice,
          sortBy,
          order,
        }));
      }}
      className="flex flex-col gap-5 rounded-card border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <AirportAutocomplete
          label="From"
          value={from}
          onSelect={(airport: AirportOption) => setFrom(airport._id)}
          required
          error={errors.route}
        />
        <Button
          type="button"
          variant="secondary"
          className="mb-[1px] min-w-10"
          aria-label="Swap departure and arrival airports"
          onClick={swapAirports}
        >
          Swap
        </Button>
        <AirportAutocomplete
          label="To"
          value={to}
          onSelect={(airport: AirportOption) => setTo(airport._id)}
          required
          error={errors.route}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1" role="group" aria-label="Trip type">
          <span className="text-sm font-medium">Trip type</span>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={!roundTrip ? 'primary' : 'secondary'}
              aria-pressed={!roundTrip}
              onClick={() => {
                setRoundTrip(false);
                setReturnDate('');
              }}
            >
              One-way
            </Button>
            <Button
              type="button"
              variant={roundTrip ? 'primary' : 'secondary'}
              aria-pressed={roundTrip}
              onClick={() => {
                setRoundTrip(true);
                setReturnDate((current) => current || date);
              }}
            >
              Round-trip
            </Button>
          </div>
        </div>
        <Input
          label="Travel date"
          name="date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        {roundTrip && (
          <Input
            label="Return date"
            name="returnDate"
            type="date"
            value={returnDate}
            min={date || undefined}
            error={errors.returnDate}
            onChange={(event) => setReturnDate(event.target.value)}
          />
        )}
        <div className="flex flex-col gap-1">
          <label htmlFor="cabin" className="text-sm font-medium">Cabin</label>
          <select
            id="cabin"
            name="cabin"
            value={cabin}
            onChange={(event) => setCabin(event.target.value as CabinClass | '')}
            className={selectClasses}
          >
            <option value="">Any</option>
            <option value="economy">Economy</option>
            <option value="premium_economy">Premium economy</option>
            <option value="business">Business</option>
            <option value="first">First</option>
          </select>
        </div>
      </div>

      <PassengerPicker
        adults={adults}
        childCount={children}
        infants={infants}
        onChange={(passengers) => {
          setAdults(passengers.adults);
          setChildren(passengers.children);
          setInfants(passengers.infants);
        }}
        adultError={errors.adults}
        infantError={errors.infants}
        totalError={errors.passengers}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Minimum price"
          name="minPrice"
          type="number"
          min="0"
          step="0.01"
          value={minPrice}
          error={errors.price}
          onChange={(event) => setMinPrice(event.target.value)}
        />
        <Input
          label="Maximum price"
          name="maxPrice"
          type="number"
          min="0"
          step="0.01"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="sortBy" className="text-sm font-medium">Sort by</label>
          <select
            id="sortBy"
            name="sortBy"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as FlightSort)}
            className={selectClasses}
          >
            <option value="departureTime">Departure time</option>
            <option value="price">Price</option>
            <option value="duration">Duration</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="order" className="text-sm font-medium">Order</label>
          <select
            id="order"
            name="order"
            value={order}
            onChange={(event) => setOrder(event.target.value as SortOrder)}
            className={selectClasses}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </div>

      {Object.keys(errors).length > 0 && !errors.price && !errors.returnDate &&
        !errors.adults && !errors.infants && !errors.passengers && (
          <p className="text-sm text-danger-600">{errors.route}</p>
        )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit">Search flights</Button>
        <Button type="button" variant="ghost" onClick={clearForm}>
          Clear
        </Button>
      </div>
    </form>
  );
}
