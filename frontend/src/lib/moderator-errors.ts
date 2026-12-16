// Task 76: clear messages for the moderator's special situations. Hana Tarek
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/itinerary-format';

export function moderatorErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // Every hotel endpoint only finds ACTIVE hotels, so a deactivated hotel looks "not found".
    if (error.status === 404 && /hotel not found/i.test(error.message)) {
      return 'Your hotel is not available. An administrator may have deactivated it. Please contact an administrator.';
    }
    if (error.status === 403) {
      return error.message && error.message !== 'Request failed'
        ? error.message
        : 'You can only manage the hotel assigned to your account.';
    }
    if (error.status >= 500 || error.message === 'Request failed') {
      return 'The server could not be reached. Check that you are online and try again.';
    }
  }
  if (error instanceof TypeError) {
    // fetch() throws a TypeError when the network is down.
    return 'The server could not be reached. Check that you are online and try again.';
  }
  return errorMessage(error);
}