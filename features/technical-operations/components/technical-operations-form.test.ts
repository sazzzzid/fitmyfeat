import { describe, expect, it } from "vitest";
import {
  backupBody,
  clientLogBody,
  deploymentBody,
  formatMib,
  incidentBody,
  redisText,
  restoreBody,
} from "@/features/technical-operations/components/technical-operations-form";

const BACKUP = "11111111-1111-4111-8111-111111111111";

describe("technical operations forms", () => {
  it("omits an empty log path and rejects a blank message", () => {
    expect(clientLogBody({ level: "error", message: "Settings page failed", path: "" })).toEqual({
      level: "error",
      message: "Settings page failed",
    });
    expect(clientLogBody({ level: "info", message: "   ", path: "" })).toEqual({
      error: "Operations values are not valid",
    });
  });

  it("requires the exact confirmation RESTORE and omits an empty note", () => {
    expect(restoreBody({ backupId: BACKUP, confirmation: "yes", note: "" })).toEqual({
      error: "Operations values are not valid",
    });
    expect(restoreBody({ backupId: BACKUP, confirmation: "RESTORE", note: "" })).toEqual({
      backupId: BACKUP,
      confirmation: "RESTORE",
    });
  });

  it("accepts a version and a non-blank incident, and shows memory in MiB", () => {
    expect(deploymentBody({ environmentLabel: "production", version: "2026.11.29", note: "" })).toEqual({
      environmentLabel: "production",
      version: "2026.11.29",
    });
    expect(incidentBody({ title: "API errors", severity: "major", summary: "Requests are failing" })).toEqual({
      title: "API errors",
      severity: "major",
      summary: "Requests are failing",
    });
    expect(backupBody({ label: "Nightly", status: "recorded", note: "Copied offsite" })).toEqual({
      label: "Nightly",
      status: "recorded",
      note: "Copied offsite",
    });
    expect(formatMib(2_097_152)).toBe("2 MiB");
    expect(redisText("not_configured")).toContain("No REDIS_URL");
    expect(redisText("not_checked")).not.toMatch(/healthy/i);
  });
});
