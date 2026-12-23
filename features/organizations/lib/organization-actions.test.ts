import { describe, expect, it } from "vitest";
import {
  branchLimitText,
  historyDetailText,
  lifecycleActions,
  lifecycleNeedsConfirm,
  organizationIsArchived,
  toCreateOrganizationBody,
  toOrganizationPatch,
} from "@/features/organizations/lib/organization-actions";
import type { OrganizationProfile } from "@/features/organizations/types/organization";

const organization: OrganizationProfile = {
  id: "org-1",
  status: "active",
  gymCode: "0042",
  gymName: "Iron Works",
  address: "1 Main Street",
  contact: "555-0100",
  timing: "06:00-22:00",
  logoValue: null,
  contactEmail: null,
  description: null,
  mapsUrl: null,
  ownerEmail: "owner@gym.test",
  ownerDisplayName: null,
  verifiedAt: null,
  submittedAt: null,
  activatedAt: null,
  archivedAt: null,
};

const values = {
  gymName: "Iron Works",
  address: "1 Main Street",
  contact: "555-0100",
  timing: "06:00-22:00",
  contactEmail: "",
  description: "",
  mapsUrl: "",
};

describe("lifecycleActions", () => {
  it("offers only the change the current status allows", () => {
    expect(lifecycleActions("setup_in_progress")).toEqual([]);
    expect(lifecycleActions("pending")).toEqual(["activate"]);
    expect(lifecycleActions("active")).toEqual(["deactivate", "suspend"]);
    expect(lifecycleActions("inactive")).toEqual(["restore", "archive"]);
    expect(lifecycleActions("suspended")).toEqual(["restore"]);
    expect(lifecycleActions("archived")).toEqual(["restore"]);
  });

  it("confirms deactivate, suspend, and archive", () => {
    expect(lifecycleNeedsConfirm("activate")).toBe(false);
    expect(lifecycleNeedsConfirm("deactivate")).toBe(true);
    expect(lifecycleNeedsConfirm("suspend")).toBe(true);
    expect(lifecycleNeedsConfirm("archive")).toBe(true);
    expect(organizationIsArchived("archived")).toBe(true);
    expect(organizationIsArchived("inactive")).toBe(false);
  });
});

describe("organization bodies", () => {
  it("omits empty optional fields on create", () => {
    expect(toCreateOrganizationBody({ ...values, ownerEmail: "owner@gym.test" })).toEqual({
      ownerEmail: "owner@gym.test",
      gymName: "Iron Works",
      address: "1 Main Street",
      contact: "555-0100",
      timing: "06:00-22:00",
    });
  });

  it("sends only changed fields and clears an optional field with null", () => {
    expect(toOrganizationPatch(values, organization)).toBeNull();
    expect(toOrganizationPatch({ ...values, gymName: "New Name", mapsUrl: "https://maps.example" }, organization)).toEqual({
      gymName: "New Name",
      mapsUrl: "https://maps.example",
    });
    expect(
      toOrganizationPatch(values, { ...organization, description: "Open late" }),
    ).toEqual({ description: null });
  });
});

describe("history and branches", () => {
  it("reads status, fields, and owner email without a password", () => {
    expect(historyDetailText({ from: "active", to: "suspended" })).toBe("Active to Suspended");
    expect(historyDetailText({ fields: ["gymName", "password"] })).toBe("gymName");
    expect(historyDetailText({ ownerEmail: "owner@gym.test" })).toBe("owner@gym.test");
    expect(historyDetailText(null)).toBe("");
  });

  it("describes the branch limit without inventing branches", () => {
    expect(branchLimitText(null)).toBe("The plan has no branch limit.");
    expect(branchLimitText(0)).toBe("The current plan allows no branches.");
    expect(branchLimitText(2)).toBe("The plan allows 2 branches.");
  });
});
