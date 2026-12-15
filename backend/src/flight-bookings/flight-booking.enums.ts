/**
 * GEN-11: the stored words are the requirement's lifecycle words, the same as the hotel
 * BookingStatus. Draft is flight-only: a basket that holds no seats yet.
 */
export enum FlightBookingStatus {
  DRAFT = 'Draft',
  PENDING_PAYMENT = 'Pending Payment',
  CONFIRMED = 'Confirmed',
  COMPLETED = 'Completed',
  EXPIRED = 'Expired',
  CANCELLED = 'Cancelled',
}

export enum PassengerType {
  ADULT = 'ADULT',
  CHILD = 'CHILD',
  INFANT = 'INFANT',
}

/** PAY-03: state of the refund of a cancelled booking (review B3, Joumana Hozayen). */
export enum RefundStatus {
  PENDING = 'PENDING',
  REFUNDED = 'REFUNDED',
  FAILED = 'FAILED',
}
