import { describe, expect, it } from "vitest";
import { mapMeResponse, serverSessionAction } from "@/lib/session/server-session";

const user = {
  id: "user-1",
  email: "owner@gym.test",
  role: "Gym_Owner",
  permissions: ["manage_members"],
};

describe("serverSessionAction", () => {
  it("redirects a signed-out visitor once", () => {
    expect(serverSessionAction("signed-out", false)).toBe("redirect");
  });

  it("renders instead of redirecting again when the browser confirmed a session seconds ago", () => {
    // Server check 401, browser check 200: the browser set the marker before coming back.
    expect(serverSessionAction(mapMeResponse(401, { message: "Unauthorized" }), true)).toBe("render-unverified");
  });

  it("renders a user and an unknown server result without redirecting", () => {
    expect(serverSessionAction(mapMeResponse(200, user), false)).toBe("render");
    expect(serverSessionAction(mapMeResponse(500, null), false)).toBe("render");
  });
});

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
