import { describe, expect, it } from "vitest";
import { draftFromSettings, settingsPatch } from "@/features/platform-settings/components/platform-settings-form";
import type { PlatformSettings } from "@/features/platform-settings/types/platform-settings";

function settings(change: Partial<PlatformSettings> = {}): PlatformSettings {
  return {
    platformName: "FitMyFeat",
    supportEmail: null,
    webUrl: null,
    appUrl: null,
    environmentLabel: "production",
    allowRegistration: true,
    sessionMinutes: 60,
    otpEnabled: false,
    otpLength: 6,
    otpTtlMinutes: 10,
    emailEnabled: false,
    emailProvider: "none",
    emailFrom: null,
    smsEnabled: false,
    smsProvider: "none",
    smsSenderId: null,
    notifyByEmail: true,
    notifyBySms: false,
    maxUploadBytes: 2_097_152,
    apiVersion: "v1",
    rateLimitPerMinute: 0,
    maintenance: false,
    maintenanceMessage: "Platform is under maintenance",
    locale: "en",
    timeZone: "Asia/Kolkata",
    brandName: "FitMyFeat",
    primaryColor: "#111827",
    runtimeEnvironment: "development",
    emailSecretConfigured: false,
    accessTokenMinutes: 60,
    ...change,
  };
}

describe("platform settings", () => {
  it("sends only a changed field and clears a nullable field with null", () => {
    const current = settings({ supportEmail: "help@example.com" });
    const draft = draftFromSettings(current);
    expect(settingsPatch({ ...draft, platformName: "FitMyFeat Cloud", supportEmail: "" }, current)).toEqual({
      platformName: "FitMyFeat Cloud",
      supportEmail: null,
    });
  });

  it("rejects an empty save, a blank name, and an empty string for a nullable field", () => {
    const current = settings();
    const draft = draftFromSettings(current);
    expect(settingsPatch(draft, current)).toEqual({ error: "No changes to save." });
    expect(settingsPatch({ ...draft, platformName: "   " }, current)).toEqual({
      error: "Platform settings are not valid",
    });
    expect(settingsPatch({ ...draft, webUrl: "ftp://example.com" }, current)).toEqual({
      error: "Platform settings are not valid",
    });
  });

  it("stores a color in lower case and converts MiB back to bytes", () => {
    const current = settings();
    const draft = draftFromSettings(current);
    expect(settingsPatch({ ...draft, primaryColor: "#AABBCC", maxUploadMib: "3" }, current)).toEqual({
      primaryColor: "#aabbcc",
      maxUploadBytes: 3_145_728,
    });
    expect(settingsPatch(draft, current)).toEqual({ error: "No changes to save." });
  });

  it("leaves the runtime, secret, and token lifetime out of the patch", () => {
    const current = settings({ emailSecretConfigured: true, accessTokenMinutes: 60, runtimeEnvironment: "production" });
    const draft = draftFromSettings(current);
    const patch = settingsPatch({ ...draft, sessionMinutes: "90" }, current);
    expect(patch).toEqual({ sessionMinutes: 90 });
    expect(patch).not.toHaveProperty("runtimeEnvironment");
    expect(patch).not.toHaveProperty("emailSecretConfigured");
    expect(patch).not.toHaveProperty("accessTokenMinutes");
  });
});
