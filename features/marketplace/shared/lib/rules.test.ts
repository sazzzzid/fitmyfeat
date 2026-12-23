import { describe, expect, it } from "vitest";
import {
  filterGyms,
  gymFiltersActive,
  gymListName,
  gymSummary,
  primaryGymAction,
  historySubject,
  marketplaceActionLabel,
  marketplaceConditionRows,
  reservationActions,
  reservationQueue,
  type GymListFilters,
} from "@/features/marketplace/shared/lib/rules";
import type { GymEligibility, GymMarketplaceConditions, MarketplaceReservation } from "@/features/marketplace/shared/types/marketplace";

const filters: GymListFilters = {
  query: "",
  access: "all",
  activation: "all",
  addonMissing: false,
  gymNotActive: false,
};

function gym(overrides: Partial<GymEligibility> = {}): GymEligibility {
  return {
    gymId: "gym-1",
    gymName: "North",
    gymStatus: "active",
    permissionEnabled: true,
    ownerPermissionGranted: true,
    suspended: false,
    suspensionReason: null,
    addonActive: true,
    subscriptionStatus: "active",
    activationStatus: "enabled",
    activityAllowed: true,
    productManagementAllowed: true,
    accessAllowed: true,
    restrictions: [],
    ...overrides,
  };
}

function reservation(status: MarketplaceReservation["status"], id: string = status): MarketplaceReservation {
  return {
    id,
    gymId: "gym-1",
    productId: "product-1",
    status,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

const openConditions: GymMarketplaceConditions = {
  platformEnabled: true,
  gymPermissionEnabled: true,
  addonActive: true,
  gymStatus: "active",
  gymActive: true,
  ownerPermissionGranted: true,
  suspended: false,
};

describe("marketplace rules", () => {
  it("labels known history actions and leaves unknown actions unchanged", () => {
    expect(marketplaceActionLabel("platform_disabled")).toBe("Platform disabled");
    expect(marketplaceActionLabel("future_action")).toBe("future_action");
  });

  it("shows the gym id when the name is missing", () => {
    expect(gymListName({ gymName: null, gymId: "gym-9" })).toBe("gym-9");
    expect(gymListName({ gymName: "  ", gymId: "gym-9" })).toBe("gym-9");
    expect(gymListName({ gymName: "North", gymId: "gym-9" })).toBe("North");
  });

  it("names a history row from the eligibility list", () => {
    expect(historySubject(null, [])).toBe("Platform or category");
    expect(historySubject("gym-1", [gym()])).toBe("North");
    expect(historySubject("missing", [])).toBe("missing");
  });

  it("picks restore, then enable, then grant products as the row action", () => {
    expect(primaryGymAction(gym({ suspended: true, permissionEnabled: false }))).toBe("restore");
    expect(primaryGymAction(gym({ permissionEnabled: false, ownerPermissionGranted: false }))).toBe("enable");
    expect(primaryGymAction(gym({ ownerPermissionGranted: false }))).toBe("grant-products");
    expect(primaryGymAction(gym())).toBeNull();
  });

  it("searches by gym name or id and counts the loaded list", () => {
    const rows = [
      gym(),
      gym({ gymId: "gym-blocked", gymName: null, accessAllowed: false, addonActive: false, activationStatus: "suspended" }),
    ];
    expect(filterGyms(rows, { ...filters, query: " north " }).map((item) => item.gymId)).toEqual(["gym-1"]);
    expect(filterGyms(rows, { ...filters, query: "BLOCKED" }).map((item) => item.gymId)).toEqual(["gym-blocked"]);
    expect(gymSummary(rows)).toEqual({ total: 2, allowed: 1, blocked: 1, suspended: 1, addonMissing: 1 });
    expect(gymFiltersActive(filters)).toBe(false);
    expect(gymFiltersActive({ ...filters, query: "x" })).toBe(true);
    expect(gymFiltersActive({ ...filters, query: "  " })).toBe(false);
  });

  it("filters gyms without recomputing eligibility", () => {
    const rows = [
      gym(),
      gym({ gymId: "blocked", accessAllowed: false, addonActive: false, gymStatus: "inactive", activationStatus: "suspended" }),
    ];
    expect(filterGyms(rows, filters).map((item) => item.gymId)).toEqual(["gym-1", "blocked"]);
    expect(filterGyms(rows, { ...filters, access: "blocked" }).map((item) => item.gymId)).toEqual(["blocked"]);
    expect(filterGyms(rows, { ...filters, activation: "suspended" }).map((item) => item.gymId)).toEqual(["blocked"]);
    expect(filterGyms(rows, { ...filters, addonMissing: true }).map((item) => item.gymId)).toEqual(["blocked"]);
    expect(filterGyms(rows, { ...filters, gymNotActive: true }).map((item) => item.gymId)).toEqual(["blocked"]);
  });

  it("marks a false gate as blocked and treats suspension the other way", () => {
    const blocked = marketplaceConditionRows({
      ...openConditions,
      platformEnabled: false,
      addonActive: false,
      gymActive: false,
      gymStatus: "suspended",
      suspended: true,
    });
    expect(blocked.find((row) => row.label === "Platform switch")).toMatchObject({ blocked: true, detail: "Off" });
    expect(blocked.find((row) => row.label === "Add-on")?.detail).toBe("Marketplace add-on is not active");
    expect(blocked.find((row) => row.label === "Suspension")).toMatchObject({ blocked: true, detail: "Suspended" });
    expect(marketplaceConditionRows(openConditions).every((row) => !row.blocked)).toBe(true);
  });

  it("offers pay only on reserved rows and fulfil only on paid rows", () => {
    expect(reservationActions("reserved")).toEqual({ pay: true, fulfil: false, cancel: true });
    expect(reservationActions("paid")).toEqual({ pay: false, fulfil: true, cancel: true });
    expect(reservationActions("fulfilled")).toEqual({ pay: false, fulfil: false, cancel: false });
    expect(reservationActions("cancelled")).toEqual({ pay: false, fulfil: false, cancel: false });
  });

  it("keeps a reserved reservation created in this visit beside the paid list", () => {
    const queue = reservationQueue({
      listed: [reservation("paid", "paid-1")],
      created: [reservation("reserved", "new-1"), reservation("paid", "paid-1")],
    });
    expect(queue.reserved.map((item) => item.id)).toEqual(["new-1"]);
    expect(queue.listed.map((item) => item.id)).toEqual(["paid-1"]);
  });
});
