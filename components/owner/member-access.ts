import { API_MESSAGES } from "@/constants/api-messages";
import { ApiError, isStatus } from "@/lib/api/client";


/** The members API uses these two responses when the gym cannot be managed yet. */
export function isMemberGymBlocked(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  if (isStatus(error, 404) && error.message === API_MESSAGES.gymNotFound) {
    return true;
  }
  return isStatus(error, 409) && error.message === API_MESSAGES.gymNotActive;
}

/**
 * A member route returns this when the gym feature is off.
 * The same message is not a missing staff flag: staff flags stay on the session.
 */
export function isGymFeatureDisabled(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 403 && error.message === API_MESSAGES.permissionDisabled;
}
