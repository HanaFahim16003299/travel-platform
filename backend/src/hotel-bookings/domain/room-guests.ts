// Added by Mohamed Hesham: HTL-16, guest rules for the rooms of one reservation.
import { BadRequestException } from '@nestjs/common';

export interface RoomGuests {
  roomId: string;
  adults: number;
  childrenAges: number[];
}

interface RoomCapacity {
  _id: unknown;
  name: string;
  maxAdults: number;
  maxChildren: number;
}

export const guestCount = (selection: RoomGuests) =>
  selection.adults + selection.childrenAges.length;

export function assertHasAdult(selections: RoomGuests[]): void {
  if (!selections.some((selection) => selection.adults > 0)) {
    throw new BadRequestException('At least one adult is required');
  }
}

/** A room's maximum occupancy is maxAdults + maxChildren, as in hotel search. */
export function assertWithinOccupancy(
  selections: RoomGuests[],
  rooms: RoomCapacity[],
): void {
  for (const room of rooms) {
    const selection = selections.find((s) => s.roomId === String(room._id));
    const maximum = room.maxAdults + room.maxChildren;
    if (selection && guestCount(selection) > maximum) {
      throw new BadRequestException(
        `Room ${room.name} exceeds its maximum occupancy of ${maximum}`,
      );
    }
  }
}
