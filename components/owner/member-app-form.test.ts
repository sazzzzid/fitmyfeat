import { describe, expect, it } from "vitest";
import { APP_INVALID, brandingPatch, contentPatch, flagPatch, messageBody } from "@/components/owner/member-app-form";

describe("member app forms", () => {
  it("stores a lowercase color and clears a name with null", () => {
    expect(brandingPatch(
      { appName: "Iron", primaryColor: "#111827", accentColor: "#2563eb" },
      { appName: "", primaryColor: "#AABBCC", accentColor: "#2563eb" },
    )).toEqual({ appName: null, primaryColor: "#aabbcc" });
  });

  it("rejects an empty save and a message without a member", () => {
    expect(contentPatch(
      { welcomeTitle: null, welcomeBody: null, supportNote: null },
      { welcomeTitle: "", welcomeBody: "", supportNote: "" },
    )).toEqual({ error: APP_INVALID });
    expect(flagPatch({ showPrice: false }, { showPrice: false })).toEqual({ error: APP_INVALID });
    expect(messageBody({ memberId: "not-an-id", body: "Hello" })).toEqual({ error: APP_INVALID });
  });
});
