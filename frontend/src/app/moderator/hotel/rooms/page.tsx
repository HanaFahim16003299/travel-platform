'use client';
// Tasks 73, 74, 77, 78 (HTL-03, HTL-05, HTL-06): list, add, edit, delete, deactivate rooms. Hana Tarek
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { RoomForm } from '@/components/moderator/RoomForm';
import { RoomDatesForm } from '@/components/moderator/RoomDatesForm';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { moderatorErrorMessage } from '@/lib/moderator-errors';
import { useAction } from '@/lib/use-action';
import { deleteRoom, listRooms, updateRoom } from '@/lib/hotel-moderator-api';
import type { Room } from '@/lib/hotel-moderator-api';
import type { Paginated } from '@/lib/api';

const PAGE_SIZE = 10;

// null = modal closed, 'new' = adding, a Room = editing that room
type Editor = null | 'new' | Room;

export default function HotelRoomsPage() {
    const { user } = useAuth();
    const hotelId = user?.assignedProvider?.providerId ?? '';
    const { run, pending } = useAction();

    const [page, setPage] = useState(1);
    const [result, setResult] = useState<Paginated<Room> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [editor, setEditor] = useState<Editor>(null);
    const [toDelete, setToDelete] = useState<Room | null>(null);
    const [datesFor, setDatesFor] = useState<Room | null>(null);
    const [toDeactivate, setToDeactivate] = useState<Room | null>(null);

    useEffect(() => {
        let active = true;
        listRooms(hotelId, { page, limit: PAGE_SIZE })
            .then((found) => {
                if (!active) return;
                // The last room of a page was deleted: go back one page.
                if (found.data.length === 0 && page > 1) {
                    setPage(page - 1);
                    return;
                }
                setResult(found);
                setError(null);
            })
            .catch((err) => {
                if (active) setError(moderatorErrorMessage(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [hotelId, page, reloadKey]);

    const reload = () => setReloadKey((key) => key + 1);

    function retry() {
        setLoading(true);
        setError(null);
        reload();
    }

    async function setRoomActive(room: Room, isActive: boolean) {
        const ok = await run(() => updateRoom(hotelId, room._id, { isActive }), {
            success: isActive ? `${room.name} is active again.` : `${room.name} was deactivated.`,
            refresh: false,
        });
        setToDeactivate(null);
        if (ok) reload();
    }

    async function confirmDelete() {
        if (!toDelete) return;
        const ok = await run(() => deleteRoom(hotelId, toDelete._id), { success: 'Room deleted.', refresh: false });
        setToDelete(null);
        if (ok) reload();
    }

    // The same buttons are used in the phone cards and in the desktop table.
    function roomActions(room: Room) {
        return (
            <>
                <Button size="small" variant="secondary" onClick={() => setDatesFor(room)} aria-label={`Manage dates of ${room.name}`}>
                    Dates
                </Button>
                {room.isActive ? (
                    <Button size="small" variant="ghost" onClick={() => setToDeactivate(room)} aria-label={`Deactivate ${room.name}`}>
                        Deactivate
                    </Button>
                ) : (
                    <Button
                        size="small"
                        variant="ghost"
                        onClick={() => void setRoomActive(room, true)}
                        disabled={pending}
                        aria-label={`Reactivate ${room.name}`}
                    >
                        Reactivate
                    </Button>
                )}
                <Button size="small" variant="secondary" onClick={() => setEditor(room)} aria-label={`Edit ${room.name}`}>
                    Edit
                </Button>
                <Button size="small" variant="ghost" onClick={() => setToDelete(room)} aria-label={`Delete ${room.name}`}>
                    Delete
                </Button>
            </>
        );
    }

    const statusBadge = (room: Room) => (
        <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${room.isActive ? 'bg-primary-50 text-primary-700' : 'bg-gray-100 text-gray-600'
                }`}
        >
            {room.isActive ? 'Active' : 'Inactive'}
        </span>
    );

    if (loading) return <LoadingState label="Loading rooms..." variant="skeleton" />;
    if (error || !result) return <ErrorState title="Could not load rooms" message={error ?? undefined} onRetry={retry} />;

    return (
        <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">Rooms</h2>
                    <p className="text-sm text-muted-500">
                        {result.meta.total} {result.meta.total === 1 ? 'room' : 'rooms'} in your hotel.
                    </p>
                </div>
                <Button onClick={() => setEditor('new')}>+ Add room</Button>
            </div>

            {result.data.length === 0 ? (
                <EmptyState title="No rooms yet" message="Add your first room so guests can book it.">
                    <Button onClick={() => setEditor('new')}>Add your first room</Button>
                </EmptyState>
            ) : (
                <>
                    {/* Phones: one card per room */}
                    <ul className="space-y-3 md:hidden">
                        {result.data.map((room) => (
                            <li key={room._id} className="rounded-card border border-gray-200 bg-white p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-semibold text-gray-900">{room.name}</p>
                                        <p className="text-sm text-muted-500">
                                            <span className="capitalize">{room.type}</span> · {room.beds} {room.beds === 1 ? 'bed' : 'beds'} ·{' '}
                                            {room.maxAdults} {room.maxAdults === 1 ? 'adult' : 'adults'}
                                            {room.maxChildren > 0 ? `, ${room.maxChildren} ${room.maxChildren === 1 ? 'child' : 'children'}` : ''}
                                        </p>
                                    </div>
                                    {statusBadge(room)}
                                </div>
                                <p className="mt-2 text-sm font-medium text-gray-900">{room.pricePerNight.toFixed(2)} / night</p>
                                <div className="mt-3 flex flex-wrap gap-2">{roomActions(room)}</div>
                            </li>
                        ))}
                    </ul>

                    {/* Tablets and computers: a table */}
                    <div className="hidden overflow-x-auto rounded-card border border-gray-200 bg-white md:block">
                        <table className="w-full min-w-[640px] text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
                                <tr>
                                    <th scope="col" className="px-4 py-3 font-semibold">Name</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Type</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Beds</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Guests</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Price / night</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                                    <th scope="col" className="px-4 py-3 font-semibold">
                                        <span className="sr-only">Actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {result.data.map((room) => (
                                    <tr key={room._id}>
                                        <td className="px-4 py-3 font-medium text-gray-900">{room.name}</td>
                                        <td className="px-4 py-3 capitalize">{room.type}</td>
                                        <td className="px-4 py-3">{room.beds}</td>
                                        <td className="px-4 py-3">
                                            {room.maxAdults} {room.maxAdults === 1 ? 'adult' : 'adults'}
                                            {room.maxChildren > 0 ? `, ${room.maxChildren} ${room.maxChildren === 1 ? 'child' : 'children'}` : ''}
                                        </td>
                                        <td className="px-4 py-3">{room.pricePerNight.toFixed(2)}</td>
                                        <td className="px-4 py-3">{statusBadge(room)}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-2">{roomActions(room)}</div>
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

            <Modal open={editor !== null} title={editor === 'new' ? 'Add a room' : 'Edit room'} onClose={() => setEditor(null)} hideCloseButton>
                {editor !== null && (
                    <RoomForm
                        key={editor === 'new' ? 'new' : editor._id}
                        hotelId={hotelId}
                        room={editor === 'new' ? undefined : editor}
                        onCancel={() => setEditor(null)}
                        onSaved={() => {
                            setEditor(null);
                            reload();
                        }}
                    />
                )}
            </Modal>

            <ConfirmDialog
                open={toDelete !== null}
                title="Delete this room?"
                message={`"${toDelete?.name ?? ''}" and its dates will be deleted. A room that was ever booked cannot be deleted; deactivate it instead.`}
                confirmLabel="Delete room"
                isLoading={pending}
                onConfirm={confirmDelete}
                onCancel={() => setToDelete(null)}
            />

            <Modal open={datesFor !== null} title="Manage dates" onClose={() => setDatesFor(null)} hideCloseButton>
                {datesFor && <RoomDatesForm key={datesFor._id} hotelId={hotelId} room={datesFor} onClose={() => setDatesFor(null)} />}
            </Modal>

            <ConfirmDialog
                open={toDeactivate !== null}
                title="Deactivate this room?"
                message={`Guests will no longer be able to book "${toDeactivate?.name ?? ''}". You can reactivate it later. A room with upcoming bookings cannot be deactivated.`}
                confirmLabel="Deactivate room"
                isLoading={pending}
                onConfirm={() => toDeactivate && void setRoomActive(toDeactivate, false)}
                onCancel={() => setToDeactivate(null)}
            />
        </section>
    );
}