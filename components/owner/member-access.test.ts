import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { isMemberGymBlocked } from "@/components/owner/member-access";

describe("isMemberGymBlocked", () => {
  it("matches a missing gym and a gym that is not active", () => {
    expect(isMemberGymBlocked(new ApiError(404, "Gym was not found"))).toBe(true);
    expect(isMemberGymBlocked(new ApiError(409, "Member management requires an active gym"))).toBe(true);
  });

  it("ignores other failures", () => {
    expect(isMemberGymBlocked(new ApiError(403, "Gym was not found"))).toBe(false);
    expect(isMemberGymBlocked(new ApiError(409, "Member limit reached"))).toBe(false);
    expect(isMemberGymBlocked(new ApiError(400, "Member values are not valid"))).toBe(false);
    expect(isMemberGymBlocked(new Error("Gym was not found"))).toBe(false);
  });
});
