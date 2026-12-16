// Flight and hotel search from an itinerary (ITN-25, ITN-26): Habiba Karim (IT3)
import type { HotelResult } from '@/lib/hotel-search';
import type { Flight, FlightMeta } from '@/types/flight';

// GET /itineraries/:id/hotels
export interface ItineraryHotelResults {
  itineraryId: string;
  // The stay the search used: check-in = first day of the group, check-out = the day after the last.
  group: { number: number; checkIn: string; checkOut: string };
  data: HotelResult[];
  meta: FlightMeta;
}

// GET /itineraries/:id/flights: one block per airport in the first day's city.
export interface ItineraryFlightResults {
  itineraryId: string;
  destinationCityId: string;
  tripType: 'one-way' | 'round-trip';
  departureDate: string;
  returnDate: string | null;
  airports: {
    destinationAirportId: string;
    data: Flight[];
    meta: FlightMeta;
    returnFlights?: Flight[];
    returnMeta?: FlightMeta;
  }[];
}
