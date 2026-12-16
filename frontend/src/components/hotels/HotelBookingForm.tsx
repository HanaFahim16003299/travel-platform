'use client';
// Hotel booking form (HTL-16): Joumana Hozayen (HT2)
// 1. pick dates  2. pick one or more free rooms with their guests  3. book them in one go.
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FormError } from '@/components/itinerary/fields';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api';
import { createHotelBooking, getFreeRooms, nightsBetween, PLATFORM_CURRENCY, todayInput } from '@/lib/hotel-bookings';
import { errorMessage, formatMoney } from '@/lib/itinerary-format';
import { pluralize } from '@/lib/pluralize';
import type { FreeRoom, FreeRoomsResult, HotelSummary } from '@/types/hotel-booking';

interface HotelBookingFormProps {
  hotel: HotelSummary;
  initialCheckIn?: string;
  initialCheckOut?: string;
}

// The guests chosen for one room.
interface Guests {
  adults: number;
  childrenAges: number[];
}

// The answer to one rooms request; the key says which dates (and attempt) it belongs to.
interface RoomsResult {
  key: string;
  rooms: FreeRoomsResult | null;
}

const CHILD_AGES = Array.from({ length: 18 }, (_, age) => age);
const selectClasses =
  'h-10 rounded-card border border-gray-300 bg-white px-2 text-gray-900 focus:outline-2 focus:outline-primary-600';

// Returns an error message for the dates, or null when they are fine.
function checkDates(checkIn: string, checkOut: string): string | null {
  if (!checkIn || !checkOut) return null;
  if (checkIn < todayInput()) return 'Check-in cannot be in the past.';
  if (nightsBetween(checkIn, checkOut) < 1) return 'Check-out must be at least one day after check-in.';
  return null;
}

export function HotelBookingForm({ hotel, initialCheckIn = '', initialCheckOut = '' }: HotelBookingFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  // Bumped to load the free rooms again (Try again, or after someone else took a room).
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<RoomsResult | null>(null);
  // roomId -> guests, only for the rooms that are ticked.
  const [selected, setSelected] = useState<Record<string, Guests>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dateError = checkDates(checkIn, checkOut);
  const datesReady = checkIn !== '' && checkOut !== '' && dateError === null;
  const requestKey = `${checkIn}|${checkOut}|${attempt}`;

  // Load the free rooms whenever valid dates are chosen.
  useEffect(() => {
    if (!datesReady) return;
    let isCurrent = true;
    getFreeRooms(hotel._id, checkIn, checkOut).then(
      (rooms) => {
        if (isCurrent) setResult({ key: requestKey, rooms });
      },
      () => {
        if (isCurrent) setResult({ key: requestKey, rooms: null });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [hotel._id, checkIn, checkOut, datesReady, requestKey]);

  // New dates mean new free rooms, so the old choice is cleared.
  function changeDates(nextIn: string, nextOut: string) {
    setCheckIn(nextIn);
    setCheckOut(nextOut);
    setSelected({});
    setFormError(null);
  }

  function toggleRoom(room: FreeRoom) {
    setSelected((current) => {
      const next = { ...current };
      if (next[room.roomId]) delete next[room.roomId];
      else next[room.roomId] = { adults: 1, childrenAges: [] };
      return next;
    });
  }

  function updateGuests(roomId: string, change: (guests: Guests) => Guests) {
    setSelected((current) => ({ ...current, [roomId]: change(current[roomId]) }));
  }

  const rooms = result?.key === requestKey ? result.rooms : undefined;
  const nights = nightsBetween(checkIn, checkOut);
  const chosenRooms = (rooms?.data ?? []).filter((room) => selected[room.roomId]);
  const total = chosenRooms.reduce((sum, room) => sum + room.totalPrice, 0);
  const guestTotal = chosenRooms.reduce(
    (sum, room) => sum + selected[room.roomId].adults + selected[room.roomId].childrenAges.length,
    0,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!datesReady) {
      setFormError(dateError ?? 'Choose your check-in and check-out dates.');
      return;
    }
    if (chosenRooms.length === 0) {
      setFormError('Choose at least one room.');
      return;
    }
    if (!chosenRooms.some((room) => selected[room.roomId].adults > 0)) {
      setFormError('At least one adult is needed.');
      return;
    }

    setSubmitting(true);
    try {
      // All rooms are booked together: if one is gone, the backend books none (HTL-18).
      const booking = await createHotelBooking({
        hotelId: hotel._id,
        checkIn,
        checkOut,
        rooms: chosenRooms.map((room) => ({ roomId: room.roomId, ...selected[room.roomId] })),
      });
      showToast('Rooms held for you. Pay to confirm the booking.', 'success');
      router.push(`/bookings/hotels/${booking._id}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      setFormError(errorMessage(error));
      // 409: someone else took a room meanwhile, so show the rooms that are still free.
      if (error instanceof ApiError && error.status === 409) {
        setSelected({});
        setAttempt((value) => value + 1);
      }
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {/* Step 1: dates */}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">1. Your dates</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Check-in"
            type="date"
            min={todayInput()}
            value={checkIn}
            onChange={(event) => changeDates(event.target.value, checkOut)}
            hint={`From ${hotel.checkInTime}`}
          />
          <Input
            label="Check-out"
            type="date"
            min={checkIn || todayInput()}
            value={checkOut}
            onChange={(event) => changeDates(checkIn, event.target.value)}
            error={dateError ?? undefined}
            hint={`Until ${hotel.checkOutTime}`}
          />
        </div>
      </section>

      {/* Step 2: rooms */}
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">2. Your rooms</h2>
        {!datesReady ? (
          <p className="text-muted-500">Choose your dates to see the free rooms.</p>
        ) : rooms === undefined ? (
          <LoadingState label="Looking for free rooms…" variant="skeleton" />
        ) : rooms === null ? (
          <ErrorState message="We could not load the free rooms." onRetry={() => setAttempt((value) => value + 1)} />
        ) : rooms.data.length === 0 ? (
          <EmptyState title="No free rooms" message="Every room is taken on these dates. Try other dates." />
        ) : (
          <ul className="flex flex-col gap-3">
            {rooms.data.map((room) => {
              const guests = selected[room.roomId];
              return (
                <li
                  key={room.roomId}
                  className={`flex flex-col gap-3 rounded-card border p-4 ${guests ? 'border-primary-600 bg-primary-50' : 'border-gray-200 bg-white'}`}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4"
                      checked={!!guests}
                      onChange={() => toggleRoom(room)}
                    />
                    <span className="flex flex-1 flex-col gap-1">
                      <span className="font-semibold">
                        {room.name} <span className="font-normal text-muted-500">({room.type})</span>
                      </span>
                      <span className="text-sm text-muted-500">
                        {pluralize(room.beds, 'bed')} · up to {pluralize(room.maxAdults, 'adult')}
                        {room.maxChildren > 0 && ` and ${pluralize(room.maxChildren, 'child')}`}
                        {room.amenities.length > 0 && ` · ${room.amenities.join(', ')}`}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold">{formatMoney(room.totalPrice, PLATFORM_CURRENCY)}</span>
                      <span className="block text-xs text-muted-500">
                        {formatMoney(room.pricePerNight, PLATFORM_CURRENCY)} × {pluralize(nights, 'night')}
                      </span>
                    </span>
                  </label>

                  {guests && (
                    <div className="flex flex-col gap-3 border-t border-gray-200 pt-3 sm:flex-row sm:items-start">
                      <label className="flex flex-col gap-1 text-sm font-medium">
                        Adults
                        <select
                          className={selectClasses}
                          value={guests.adults}
                          onChange={(event) =>
                            updateGuests(room.roomId, (g) => ({ ...g, adults: Number(event.target.value) }))
                          }
                        >
                          {Array.from({ length: room.maxAdults + 1 }, (_, count) => (
                            <option key={count} value={count}>
                              {count}
                            </option>
                          ))}
                        </select>
                      </label>

                      <div className="flex flex-1 flex-col gap-2 text-sm">
                        <span className="font-medium">Children</span>
                        {guests.childrenAges.map((age, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <label className="flex items-center gap-2">
                              Child {index + 1}, age
                              <select
                                className={selectClasses}
                                value={age}
                                onChange={(event) =>
                                  updateGuests(room.roomId, (g) => ({
                                    ...g,
                                    childrenAges: g.childrenAges.map((a, i) => (i === index ? Number(event.target.value) : a)),
                                  }))
                                }
                              >
                                {CHILD_AGES.map((value) => (
                                  <option key={value} value={value}>
                                    {value}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <Button
                              size="small"
                              variant="ghost"
                              onClick={() =>
                                updateGuests(room.roomId, (g) => ({
                                  ...g,
                                  childrenAges: g.childrenAges.filter((_, i) => i !== index),
                                }))
                              }
                            >
                              Remove
                            </Button>
                          </div>
                        ))}
                        {guests.childrenAges.length < room.maxChildren ? (
                          <Button
                            size="small"
                            variant="secondary"
                            className="w-fit"
                            onClick={() =>
                              updateGuests(room.roomId, (g) => ({ ...g, childrenAges: [...g.childrenAges, 5] }))
                            }
                          >
                            Add a child
                          </Button>
                        ) : (
                          room.maxChildren === 0 && <span className="text-muted-500">This room takes no children.</span>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Step 3: summary, policies and booking */}
      <section className="flex flex-col gap-3 rounded-card border border-gray-200 bg-white p-4">
        <h2 className="text-xl font-semibold">3. Summary</h2>
        <p>
          {pluralize(chosenRooms.length, 'room')} · {pluralize(guestTotal, 'guest')} · {pluralize(nights, 'night')}
        </p>
        <p className="text-2xl font-bold">{formatMoney(total, PLATFORM_CURRENCY)}</p>

        {hotel.policies && hotel.policies.cancellationTiers.length > 0 && (
          <div className="text-sm">
            <p className="font-medium">Cancellation policy</p>
            <ul className="list-disc pl-5 text-muted-500">
              {[...hotel.policies.cancellationTiers]
                .sort((a, b) => b.daysBeforeCheckIn - a.daysBeforeCheckIn)
                .map((tier) => (
                  <li key={tier.daysBeforeCheckIn}>
                    {tier.refundPercent}% back if you cancel {pluralize(tier.daysBeforeCheckIn, 'day')} or more before
                    check-in
                  </li>
                ))}
            </ul>
          </div>
        )}
        <p className="text-sm text-muted-500">
          Booking holds the rooms for a short time. The booking is confirmed only after payment.
        </p>

        <FormError message={formError} />
        <Button type="submit" size="large" isLoading={submitting} disabled={chosenRooms.length === 0} className="w-fit">
          Book {pluralize(chosenRooms.length, 'room')}
        </Button>
      </section>
    </form>
  );
}
