// Added by Mohamed Hesham: ACC-12
import { AccountStatus } from '../enums/index.js';

/** What other people see as the author of a deactivated account's comments and reviews. */
export const DELETED_USER = { firstName: 'Deleted', lastName: 'user' } as const;

export const isDeactivated = (user: { status?: string }) =>
  user.status === AccountStatus.Deactivated;
