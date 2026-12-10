import { ApiError, isStatus } from "@/lib/api/client";

const GYM_MISSING = "Gym was not found";
const GYM_INACTIVE = "Member management requires an active gym";
const GYM_FEATURE_OFF = "Permission is disabled";

/** The members API uses these two responses when the gym cannot be managed yet. */
export function isMemberGymBlocked(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  if (isStatus(error, 404) && error.message === GYM_MISSING) {
    return true;
  }
  return isStatus(error, 409) && error.message === GYM_INACTIVE;
}

/**
 * A member route returns this when the gym feature is off.
 * The same message is not a missing staff flag: staff flags stay on the session.
 */
export function isGymFeatureDisabled(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 403 && error.message === GYM_FEATURE_OFF;
}
