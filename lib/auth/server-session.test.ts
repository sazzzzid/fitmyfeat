import { describe, expect, it } from "vitest";
import { mapMeResponse } from "@/lib/auth/server-session";

const user = {
  id: "user-1",
  email: "owner@gym.test",
  role: "Gym_Owner",
  permissions: ["manage_members"],
};

describe("mapMeResponse", () => {
  it("returns the user on 200", () => {
    expect(mapMeResponse(200, user)).toEqual(user);
  });

  it("returns signed-out on 401", () => {
    expect(mapMeResponse(401, { message: "Unauthorized" })).toBe("signed-out");
  });

  it("returns null on 500 and on a 200 that is not a user", () => {
    expect(mapMeResponse(500, { message: "down" })).toBeNull();
    expect(mapMeResponse(200, { ok: true })).toBeNull();
    expect(mapMeResponse(200, null)).toBeNull();
  });
});
