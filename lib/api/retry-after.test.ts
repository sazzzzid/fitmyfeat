import { describe, expect, it } from "vitest";
import { parseRetryAfter } from "@/lib/api/retry-after";
import { ApiError } from "@/lib/api/client";
import { cooldownSeconds, DEFAULT_COOLDOWN_SECONDS } from "@/lib/auth/rate-limit";

describe("parseRetryAfter", () => {
  it("reads delta-seconds", () => {
    expect(parseRetryAfter("120")).toBe(120);
    expect(parseRetryAfter(" 0 ")).toBe(0);
  });

  it("reads an HTTP date relative to now and never goes below zero", () => {
    const now = Date.parse("2026-12-12T10:00:00Z");
    expect(parseRetryAfter("Sat, 12 Dec 2026 10:00:45 GMT", now)).toBe(45);
    expect(parseRetryAfter("Sat, 12 Dec 2026 09:59:00 GMT", now)).toBe(0);
  });

  it("returns null for a missing or broken value", () => {
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter("")).toBeNull();
    expect(parseRetryAfter("soon")).toBeNull();
    expect(parseRetryAfter("-5")).toBeNull();
  });
});

describe("cooldownSeconds", () => {
  it("uses Retry-After on a 429 and falls back when it is unreadable", () => {
    expect(cooldownSeconds(new ApiError(429, "Rate limit exceeded", { retryAfterSeconds: 12 }))).toBe(12);
    expect(cooldownSeconds(new ApiError(429, "Rate limit exceeded"))).toBe(DEFAULT_COOLDOWN_SECONDS);
  });

  it("is null for any other error", () => {
    expect(cooldownSeconds(new ApiError(401, "Invalid"))).toBeNull();
    expect(cooldownSeconds(new Error("x"))).toBeNull();
  });
});
