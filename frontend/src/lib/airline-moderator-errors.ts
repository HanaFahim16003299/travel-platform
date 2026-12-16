// Task 85: clear messages for the airline moderator's special situations. Hana Tarek
// (Named separately from the hotel's moderator-errors.ts so the two PRs cannot conflict.)
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/itinerary-format';

const UNREACHABLE = 'The server could not be reached. Check that you are online and try again.';

export function airlineErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404 && /airline not found/i.test(error.message)) {
      return 'Your airline is not available right now. Please contact an administrator.';
    }
    if (error.status === 409 && /inactive airline/i.test(error.message)) {
      return 'Your airline has been deactivated by an administrator, so flights cannot be added. Please contact an administrator.';
    }
    if (error.status === 403) {
      return error.message && error.message !== 'Request failed'
        ? error.message
        : 'You can only manage the airline assigned to your account.';
    }
    if (error.status >= 500 || error.message === 'Request failed') return UNREACHABLE;
  }
  if (error instanceof TypeError) return UNREACHABLE; // fetch() throws TypeError when the network is down
  return errorMessage(error);
}