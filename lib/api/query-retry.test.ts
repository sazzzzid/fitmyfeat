import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { MAX_QUERY_RETRIES, shouldRetryQuery } from "@/lib/api/query-retry";

describe("shouldRetryQuery", () => {
  it.each([400, 401, 403, 404, 429])("never retries %i", (status) => {
    expect(shouldRetryQuery(0, new ApiError(status, "x"))).toBe(false);
  });

  it("retries a server or network error up to the limit", () => {
    expect(shouldRetryQuery(0, new ApiError(500, "x"))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError(0, "Unable to reach the server."))).toBe(true);
    expect(shouldRetryQuery(MAX_QUERY_RETRIES, new ApiError(503, "x"))).toBe(false);
  });
});
