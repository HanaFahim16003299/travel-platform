export const panel = 'rounded-card border border-muted-200 bg-white p-5 space-y-4 shadow-sm';
export const button =
  'inline-block rounded-card bg-primary-600 px-5 py-3 font-medium text-white hover:bg-primary-700 disabled:opacity-50';
export const field = 'block w-full rounded-card border border-muted-300 p-3 mt-1';
export const wrap = 'mx-auto max-w-3xl space-y-6 px-4 py-10';
export const validId = (s: string) => /^[a-f0-9]{24}$/i.test(s);
export type FlightBooking = {
  _id: string;
  bookingReference?: string;
  status: string;
  currency: string;
  totalPrice: number;
  baseFare: number;
  baggageFees: number;
  segments: { flightNumber: string; cabinClass: string; departureAt: string; arrivalAt: string }[];
  passengers: {
    firstName: string;
    lastName: string;
    type: string;
    extraBags: number;
    ticketNumber?: string;
  }[];
  holdExpiresAt?: string;
  refundAmount?: number;
  refundStatus?: string;
  refundId?: string;
};
