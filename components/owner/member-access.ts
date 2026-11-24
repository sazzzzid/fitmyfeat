import { ApiError, isStatus } from "@/lib/api/client";

const GYM_MISSING = "Gym was not found";
const GYM_INACTIVE = "Member management requires an active gym";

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
