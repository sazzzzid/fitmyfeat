import { ApiError } from "@/lib/api/client";

/**
 * Used when a 429 has no readable `Retry-After`. A cross-origin response only exposes that header
 * when the API lists it in `Access-Control-Expose-Headers`.
 */
export const DEFAULT_COOLDOWN_SECONDS = 60;

/** Seconds the submit button stays disabled after a 429. Null for any other error. */
export function cooldownSeconds(error: unknown): number | null {
  if (!(error instanceof ApiError) || error.statusCode !== 429) {
    return null;
  }
  return error.retryAfterSeconds ?? DEFAULT_COOLDOWN_SECONDS;
}
