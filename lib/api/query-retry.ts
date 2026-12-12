import { ApiError } from "@/lib/api/client";

/** These answers do not change on a retry. A 429 must wait for `Retry-After`, not retry. */
const NO_RETRY_STATUSES: ReadonlySet<number> = new Set([400, 401, 403, 404, 429]);

export const MAX_QUERY_RETRIES = 2;

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY_STATUSES.has(error.statusCode)) {
    return false;
  }
  return failureCount < MAX_QUERY_RETRIES;
}
