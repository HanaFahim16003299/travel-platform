// Admin oversight types: Mohamed Elhamy (AD2)

export type AdminBookingType = 'flight' | 'hotel';
// GEN-11: flights and hotels use the same status words (flights add Draft).
export type HotelBookingStatus =
  | 'Pending Payment'
  | 'Confirmed'
  | 'Cancelled'
  | 'Expired'
  | 'Completed';
export type FlightBookingStatus = 'Draft' | HotelBookingStatus;
export type AdminBookingStatus = FlightBookingStatus | HotelBookingStatus;

export interface AdminFlightBookingDates {
  departureAt: string | null;
  arrivalAt: string | null;
}

export interface AdminHotelBookingDates {
  checkIn: string;
  checkOut: string;
}

export interface AdminBooking {
  id: string;
  bookingType: AdminBookingType;
  reference: string | null;
  userId: string;
  userName: string | null;
  provider: string | null;
  providerName: string | null;
  dates: AdminFlightBookingDates | AdminHotelBookingDates;
  amount: number;
  currency: string;
  status: AdminBookingStatus;
  paymentId: string | null;
  createdAt: string;
}

export type ReportTargetType = 'post' | 'comment' | 'review' | 'itinerary';
export type ReportStatus = 'pending' | 'dismissed' | 'content_hidden' | 'content_deleted';
export type ReportAction = 'dismiss' | 'hide' | 'delete';

export interface ReportedContent {
  id?: string;
  type?: ReportTargetType;
  title?: string;
  body?: string;
  content?: string;
  text?: string;
  name?: string;
  description?: string;
  authorId?: string;
  postId?: string;
  status?: string;
  hidden?: boolean;
  createdAt?: string;
  [key: string]: unknown;
}

export interface ContentReport {
  _id: string;
  reporter: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  status: ReportStatus;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  adminNote?: string | null;
  createdAt: string;
  target: ReportedContent | null;
}

export interface AdminAuditActor {
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
}

export type KnownAdminAuditAction =
  | 'PROVIDER_REACTIVATED'
  | 'PROVIDER_DEACTIVATED'
  | 'MODERATOR_CREATED'
  | 'ACCOUNT_SUSPENDED'
  | 'ACCOUNT_REACTIVATED'
  | 'PASSWORD_RESET_BY_ADMIN'
  | 'CONTENT_DELETED'
  | 'CONTENT_HIDDEN'
  | 'CONTENT_REPORT_DISMISSED';

export interface AuditLogEntry {
  _id: string;
  actor?: AdminAuditActor | string | null;
  actorRole?: string;
  action: KnownAdminAuditAction | (string & {});
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
