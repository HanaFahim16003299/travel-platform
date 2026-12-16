'use client';
// Task 82 (FLT-02 – FLT-06, FLT-30): list, create, edit and cancel the airline's flights. Hana Tarek
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthProvider';
import { FlightForm } from '@/components/moderator/FlightForm';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { airlineErrorMessage } from '@/lib/airline-moderator-errors';
import { useAction } from '@/lib/use-action';
import { cancelFlight, formatAirportTime, getAirline, listAirlineFlights, listAirports } from '@/lib/airline-moderator-api';
import type { Airport, FlightStatus, ModeratorFlight } from '@/lib/airline-moderator-api';
import type { Paginated } from '@/lib/api';

const PAGE_SIZE = 10;

type Editor = null | 'new' | ModeratorFlight;

const STATUS_STYLE: Record<FlightStatus, string> = {
    scheduled: 'bg-primary-50 text-primary-700',
    cancelled: 'bg-red-50 text-danger-700',
    departed: 'bg-gray-100 text-gray-600',
};

export default function AirlineFlightsPage() {
    const { user } = useAuth();
    const airlineId = user?.assignedProvider?.providerId ?? '';
    const { run, pending } = useAction();

    const [page, setPage] = useState(1);
    const [result, setResult] = useState<Paginated<ModeratorFlight> | null>(null);
    const [airports, setAirports] = useState<Map<string, Airport>>(new Map());
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [editor, setEditor] = useState<Editor>(null);
    const [toCancel, setToCancel] = useState<ModeratorFlight | null>(null);
    const [airlineActive, setAirlineActive] = useState(true);

    useEffect(() => {
        let active = true;
        // Flights and the (small) airport list are loaded together, so every row can show codes and local times.
        Promise.all([listAirlineFlights(airlineId, { page, limit: PAGE_SIZE }), listAirports(), getAirline(airlineId)])
            .then(([flights, airportPage, airline]) => {
                if (!active) return;
                setResult(flights);
                setAirports(new Map(airportPage.data.map((a) => [a._id, a])));
                setError(null);
                setAirlineActive(airline.isActive);
            })
            .catch((err) => {
                if (active) setError(airlineErrorMessage(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [airlineId, page, reloadKey]);

    const reload = () => setReloadKey((key) => key + 1);

    function retry() {
        setLoading(true);
        setError(null);
        reload();
    }

    async function confirmCancel() {
        if (!toCancel) return;
        const ok = await run(() => cancelFlight(toCancel._id), { success: `Flight ${toCancel.flightNumber} cancelled.`, refresh: false });
        setToCancel(null);
        if (ok) reload();
    }

    const code = (airportId: string) => airports.get(airportId)?.iataCode ?? '???';
    const city = (airportId: string) => airports.get(airportId)?.cityName ?? '';
    const at = (utc: string, airportId: string) => formatAirportTime(utc, airports.get(airportId)?.timeZone ?? 'UTC');

    function flightActions(flight: ModeratorFlight) {
        return (
            <>
                <Link
                    href={`/moderator/airline/flights/${flight._id}`}
                    className="inline-flex h-8 items-center rounded-card border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:bg-primary-50"
                >
                    Cabins &amp; bookings
                </Link>
                {flight.status === 'scheduled' && (
                    <>
                        <Button size="small" variant="secondary" onClick={() => setEditor(flight)} aria-label={`Edit flight ${flight.flightNumber}`}>
                            Edit
                        </Button>
                        <Button size="small" variant="ghost" onClick={() => setToCancel(flight)} aria-label={`Cancel flight ${flight.flightNumber}`}>
                            Cancel flight
                        </Button>
                    </>
                )}
            </>
        );
    }

    const statusBadge = (status: FlightStatus) => (
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_STYLE[status]}`}>{status}</span>
    );

    if (loading) return <LoadingState label="Loading flights..." variant="skeleton" />;
    if (error || !result) return <ErrorState title="Could not load flights" message={error ?? undefined} onRetry={retry} />;

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">Flights</h2>
                    <p className="text-sm text-muted-500">
                        {result.meta.total} {result.meta.total === 1 ? 'flight' : 'flights'}, by departure time. Times are local at each airport.
                    </p>
                </div>
                {airlineActive && <Button onClick={() => setEditor('new')}>+ Create flight</Button>}
            </div>

            {!airlineActive && (
                <p role="status" className="rounded-card border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
                    An administrator has deactivated your airline. Travellers cannot find these flights, and new flights cannot be
                    created until it is reactivated. You can still view flights, cabins and bookings.
                </p>
            )}

            {result.data.length === 0 ? (
                <EmptyState
                    title="No flights yet"
                    message={airlineActive ? 'Create your first flight so travellers can find and book it.' : 'Flights can be created once your airline is reactivated.'}
                >
                    {airlineActive && <Button onClick={() => setEditor('new')}>Create your first flight</Button>}
                </EmptyState>
            ) : (
                <>
                    {/* Phones: one card per flight */}
                    <ul className="space-y-3 md:hidden">
                        {result.data.map((f) => (
                            <li key={f._id} className="rounded-card border border-gray-200 bg-white p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-mono font-semibold text-gray-900">{f.flightNumber}</p>
                                        <p className="text-sm text-gray-900">
                                            {code(f.departureAirportId)} → {code(f.arrivalAirportId)}
                                        </p>
                                    </div>
                                    {statusBadge(f.status)}
                                </div>
                                <p className="mt-2 text-sm text-muted-500">
                                    Departs {at(f.departureTime, f.departureAirportId)} · Arrives {at(f.arrivalTime, f.arrivalAirportId)}
                                </p>
                                <div className="mt-3 flex flex-wrap gap-2">{flightActions(f)}</div>
                            </li>
                        ))}
                    </ul>

                    {/* Tablets and computers: a table */}
                    <div className="hidden overflow-x-auto rounded-card border border-gray-200 bg-white md:block">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
                                <tr>
                                    <th scope="col" className="px-4 py-3 font-semibold">Flight</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Route</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Departs (local)</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Arrives (local)</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {result.data.map((f) => (
                                    <tr key={f._id}>
                                        <td className="px-4 py-3 font-mono font-semibold">{f.flightNumber}</td>
                                        <td className="px-4 py-3">
                                            {code(f.departureAirportId)} → {code(f.arrivalAirportId)}
                                            <span className="block text-xs text-muted-500">
                                                {city(f.departureAirportId)} → {city(f.arrivalAirportId)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">{at(f.departureTime, f.departureAirportId)}</td>
                                        <td className="px-4 py-3 whitespace-nowrap">{at(f.arrivalTime, f.arrivalAirportId)}</td>
                                        <td className="px-4 py-3">{statusBadge(f.status)}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">{flightActions(f)}</div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <Pagination
                page={result.meta.page}
                totalPages={result.meta.totalPages}
                total={result.meta.total}
                limit={PAGE_SIZE}
                onPageChange={(next) => {
                    setLoading(true);
                    setPage(next);
                }}
            />

            <Modal open={editor !== null} title={editor === 'new' ? 'Create a flight' : 'Edit flight'} onClose={() => setEditor(null)} hideCloseButton>
                {editor !== null && (
                    <FlightForm
                        key={editor === 'new' ? 'new' : editor._id}
                        airlineId={airlineId}
                        flight={editor === 'new' ? undefined : editor}
                        airports={airports}
                        onCancel={() => setEditor(null)}
                        onSaved={() => {
                            setEditor(null);
                            reload();
                        }}
                    />
                )}
            </Modal>

            <ConfirmDialog
                open={toCancel !== null}
                title={`Cancel flight ${toCancel?.flightNumber ?? ''}?`}
                message="Every confirmed booking on this flight will be cancelled with a full refund, held seats are released and passengers are notified. This cannot be undone."
                confirmLabel="Cancel flight"
                isLoading={pending}
                onConfirm={confirmCancel}
                onCancel={() => setToCancel(null)}
            />
        </section>
    );
}