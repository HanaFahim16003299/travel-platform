// Rows H1, H2, H4 and R1-R8 with their open and blocked nights.
import { RoomType } from '../../hotels/constants/room-type.js';
import { Hotel } from '../../hotels/schemas/hotel.schema.js';
import { RoomAvailability } from '../../hotels/schemas/room-availability.schema.js';
import { Room } from '../../hotels/schemas/room.schema.js';
import { seedId, type SeedContext } from '../seed-context.js';
import { storeImage } from '../seed-media.js';
import { TIERS } from '../seed.config.js';

/** First and last night, in days after D. */
type Nights = [first: number, last: number];

interface RoomRow {
  key: string;
  hotel: string;
  name: string;
  price: number;
  open: Nights;
  blocked?: Nights;
}

// A stay "D+5 to D+8" uses the nights D+5, D+6 and D+7: the check-out day is not a night.
const ROOMS: RoomRow[] = [
  { key: 'R1', hotel: 'H1', name: 'Room 101', price: 1000, open: [1, 30] },
  { key: 'R2', hotel: 'H1', name: 'Room 102', price: 1500, open: [1, 30] },
  { key: 'R3', hotel: 'H1', name: 'Room 103', price: 1200, open: [1, 30] },
  { key: 'R4', hotel: 'H1', name: 'Room 104', price: 1000, open: [1, 30] },
  { key: 'R5', hotel: 'H1', name: 'Room 105', price: 1000, open: [1, 30], blocked: [5, 8] },
  { key: 'R6', hotel: 'H1', name: 'Room 106', price: 2000, open: [1, 30] },
  { key: 'R7', hotel: 'H1', name: 'Room 107', price: 2000, open: [1, 30] },
  { key: 'R8', hotel: 'H1', name: 'Room 108', price: 900, open: [1, 30] },
  { key: 'H2-R1', hotel: 'H2', name: 'Room 201', price: 800, open: [5, 7] },
  { key: 'H2-R2', hotel: 'H2', name: 'Room 202', price: 800, open: [5, 7] },
  { key: 'H4-R1', hotel: 'H4', name: 'Room 301', price: 700, open: [7, 8] },
  { key: 'H4-R2', hotel: 'H4', name: 'Room 302', price: 700, open: [7, 8] },
];

const within = (day: number, range?: Nights) => !!range && day >= range[0] && day <= range[1];

export async function seedHotels(ctx: SeedContext) {
  const photos = (...files: string[]) => files.map((file) => storeImage(file).url);
  const common = {
    checkInTime: '14:00',
    checkOutTime: '12:00',
    policies: {
      cancellationTiers: TIERS.map(([daysBeforeCheckIn, refundPercent]) => ({ daysBeforeCheckIn, refundPercent })),
      houseRules: ['No smoking'],
    },
  };
  await ctx.model(Hotel).create([
    {
      ...common,
      _id: seedId('H1'),
      name: 'Nile Grand Hotel',
      description: 'Synthetic main hotel next to the river.',
      cityId: ctx.ref('city', 'cairo'),
      address: '1 Corniche Street, Cairo',
      starRating: 5,
      amenities: ['Wi-Fi', 'Pool', 'Breakfast', 'Gym'],
      images: photos('hotel-1.jpg', 'hotel-2.jpg', 'hotel-3.jpg'),
    },
    {
      ...common,
      _id: seedId('H2'),
      name: 'Garden City Inn',
      description: 'Synthetic hotel without any reviews.',
      cityId: ctx.ref('city', 'cairo'),
      address: '12 Garden Street, Cairo',
      starRating: 3,
      amenities: ['Wi-Fi'],
      images: photos('hotel-2.jpg'),
    },
    {
      ...common,
      _id: seedId('H4'),
      name: 'Luxor Temple Lodge',
      description: 'Synthetic hotel for the itinerary hotel search.',
      cityId: ctx.ref('city', 'luxor'),
      address: '5 Temple Road, Luxor',
      starRating: 4,
      amenities: ['Wi-Fi', 'Breakfast'],
      images: photos('hotel-3.jpg'),
    },
  ]);

  await ctx.model(Room).create(
    ROOMS.map(({ key, hotel, name, price }) => ({
      _id: seedId(key),
      hotelId: seedId(hotel),
      name,
      type: RoomType.DOUBLE,
      beds: 1,
      maxAdults: 2,
      maxChildren: 0,
      pricePerNight: price,
      amenities: ['Air conditioning'],
    })),
  );

  await ctx.model(RoomAvailability).insertMany(
    ROOMS.flatMap(({ key, hotel, open: [first, last], blocked }) =>
      Array.from({ length: last - first + 1 }, (_, i) => ({
        roomId: seedId(key),
        hotelId: seedId(hotel),
        date: ctx.day(first + i),
        isBlocked: within(first + i, blocked),
      })),
    ),
  );
}
