import { describe, expect, it } from "vitest";
import {
  accessActions,
  accessNeedsConfirm,
  canAssignOrganization,
  canEditOwnerProfile,
  loginResultLabel,
  ownerCreateMessage,
  profileValueMessage,
  userHistoryDetail,
} from "@/features/users/components/owner-admin";
import { PASSWORD_RULE_MESSAGE } from "@/lib/password-rules";

const owner = {
  id: "owner-1",
  disabledAt: null,
  lockedAt: null,
};

describe("owner create and profile values", () => {
  it("rejects a missing email, a bad email, and a password outside 10 to 128 characters", () => {
    expect(ownerCreateMessage("", "secret")).toBe("Email_Address is required");
    expect(ownerCreateMessage("not-an-email", "secret")).toBe("Email_Address is not valid");
    expect(ownerCreateMessage("owner@gym.test", "")).toBe(PASSWORD_RULE_MESSAGE);
    expect(ownerCreateMessage("owner@gym.test", "x".repeat(9))).toBe(PASSWORD_RULE_MESSAGE);
    expect(ownerCreateMessage("owner@gym.test", " ".repeat(10))).toBeNull();
    expect(ownerCreateMessage("owner@gym.test", "x".repeat(129))).toBe(PASSWORD_RULE_MESSAGE);
  });

  it("requires a display name and contact that contain a non-space character", () => {
    expect(profileValueMessage("Ada", "555-0100")).toBeNull();
    expect(profileValueMessage("   ", "555-0100")).toBe(
      "Display name or contact value is empty or exceeds the maximum length",
    );
    expect(profileValueMessage("Ada", "a".repeat(255))).toBe(
      "Display name or contact value is empty or exceeds the maximum length",
    );
  });
});

describe("access actions", () => {
  it("hides deactivate and lock on the signed-in admin", () => {
    expect(accessActions(owner, "owner-1")).toEqual([]);
    expect(accessActions({ ...owner, disabledAt: "2026-01-01T00:00:00.000Z" }, "owner-1")).toEqual(["activate"]);
    expect(accessActions({ ...owner, lockedAt: "2026-01-01T00:00:00.000Z" }, "owner-1")).toEqual(["unlock"]);
  });

  it("offers the action that matches the account state", () => {
    expect(accessActions(owner, "admin-1")).toEqual(["deactivate", "lock"]);
    expect(accessActions({ ...owner, disabledAt: "2026-01-01T00:00:00.000Z", lockedAt: "2026-01-01T00:00:00.000Z" }, "admin-1")).toEqual([
      "activate",
      "unlock",
    ]);
    expect(accessNeedsConfirm("deactivate")).toBe(true);
    expect(accessNeedsConfirm("lock")).toBe(true);
    expect(accessNeedsConfirm("activate")).toBe(false);
  });

  it("edits and assigns an organization only for a gym owner without one", () => {
    expect(canEditOwnerProfile("Gym_Owner")).toBe(true);
    expect(canEditOwnerProfile("Gym_Staff")).toBe(false);
    expect(canEditOwnerProfile("Super_Admin")).toBe(false);
    expect(canAssignOrganization({ role: "Gym_Owner", organization: null })).toBe(true);
    expect(canAssignOrganization({ role: "Gym_Owner", organization: { id: "org", gymName: "Iron", status: "active" } })).toBe(false);
    expect(canAssignOrganization({ role: "Gym_Staff", organization: null })).toBe(false);
  });
});

describe("history and logins", () => {
  it("labels login results and skips password details", () => {
    expect(loginResultLabel("invalid_credentials")).toBe("Invalid password");
    expect(loginResultLabel("success")).toBe("Success");
    expect(userHistoryDetail({ fields: ["displayName", "contact", "password"] })).toBe("displayName, contact");
    expect(userHistoryDetail({ role: "Gym_Owner" })).toBe("Gym_Owner");
    expect(userHistoryDetail({ organizationId: "org-1" })).toBe("org-1");
    expect(userHistoryDetail({ password: "secret" })).toBe("");
  });
});
