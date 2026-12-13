// Flight types: Mohamed Elhamy (FL1)

export type CabinClass = 'economy' | 'premium_economy' | 'business' | 'first';
export type FlightStatus = 'scheduled' | 'cancelled' | 'departed';
export type FlightSort = 'departureTime' | 'price' | 'duration';
export type SortOrder = 'asc' | 'desc';

export interface FlightCabin {
  _id: string;
  cabinClass: CabinClass;
  capacity: number;
  availableSeats: number;
  price: number;
  currency: string;
  freeCheckedBags?: number;
  checkedBagWeightKg?: number;
}

export interface BaggagePolicy {
  carryOnBags: number;
  checkedBags: number;
  checkedBagWeightKg: number;
  carryOnWeightKg?: number;
  extraBagPrice?: number;
  maxExtraBags: number;
}

export interface CancellationTier {
  daysBefore: number;
  refundPercent: number;
}

export interface CancellationPolicy {
  refundable: boolean;
  cancellationFee: number;
  cancellationDeadlineHours: number;
  refundPercentage: number;
  tiers: CancellationTier[];
}

export interface Airline {
  _id: string;
  name: string;
  code: string;
  description?: string;
  logo?: string;
  country?: string;
  baggagePolicy?: BaggagePolicy;
  cancellationPolicy?: CancellationPolicy;
  isActive?: boolean;
}

export interface Airport {
  _id: string;
  iataCode: string;
  name: string;
  cityId?: string;
  cityName: string;
  countryCode?: string;
  countryName?: string;
  timeZone: string;
}

export interface Flight {
  _id: string;
  airlineId: string | Airline;
  flightNumber: string;
  departureAirportId: string;
  arrivalAirportId: string;
  departureTime: string;
  arrivalTime: string;
  departureDate?: string;
  status: FlightStatus;
  cabins: FlightCabin[];
  lowestPrice?: number;
}

export interface FlightMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FlightSearchResult {
  data: Flight[];
  meta: FlightMeta;
  returnFlights?: Flight[];
  returnMeta?: FlightMeta;
}

export interface FlightSearchParams {
  departureAirportId: string;
  arrivalAirportId: string;
  departureDate?: string;
  departureTimeZone?: string;
  returnDate?: string;
  returnTimeZone?: string;
  cabinClass?: CabinClass;
  adultCount?: number;
  childCount?: number;
  infantCount?: number;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: FlightSort;
  order?: SortOrder;
  page?: number;
  limit?: number;
}
