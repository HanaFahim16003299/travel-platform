export const NotificationType = {
  BookingStateChanged: 'booking_state_changed',
  PaymentUpdate: 'payment_update',
  RefundUpdate: 'refund_update',
  FlightCancelled: 'flight_cancelled',
  // Added by Mohamed Hesham: FLT-05, GEN-01
  FlightScheduleChanged: 'flight_schedule_changed',
  AccountStatus: 'account_status',
  ProviderStatus: 'provider_status',
  ContentModeration: 'content_moderation',
  General: 'general',
} as const;
