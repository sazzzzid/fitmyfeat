import { describe, expect, it } from "vitest";
import { clearAccessToken, getAccessToken, setAccessToken } from "@/lib/auth/token";

describe("access token", () => {
  it("stores and drops the sign-in token without reading a cookie", () => {
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
    setAccessToken("signed-in-token");
    expect(getAccessToken()).toBe("signed-in-token");
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });
});
