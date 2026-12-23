import { describe, expect, it } from "vitest";
import {
  addonActionLabel,
  addonNotices,
  canRequestAddon,
  complimentaryExpiresAt,
  ownerPurchaseBlock,
  separateCatalogPrice,
  visibleAdminAddonActions,
  primaryAdminAddonAction,
} from "@/features/marketplace/addon/lib/addon";
import type { MarketplaceAddonView } from "@/features/marketplace/addon/types/marketplace-addon";

function view(overrides: Partial<MarketplaceAddonView> = {}): MarketplaceAddonView {
  return {
    gymId: "gym-1",
    gymStatus: "active",
    baseSubscriptionStatus: "active",
    includedInPlan: false,
    purchasedSeparately: false,
    addonActive: false,
    catalog: {
      monthlyPricePaise: 10000,
      quarterlyPricePaise: 27000,
      yearlyPricePaise: 100000,
      trialDays: 14,
      isActive: true,
    },
    subscription: null,
    pendingPayment: null,
    renewal: null,
    trialAvailable: false,
    ...overrides,
  };
}

describe("marketplace add-on", () => {
  it("labels catalog and subscription actions and keeps unknown actions", () => {
    expect(addonActionLabel("addon_marked_paid")).toBe("Add-on marked paid");
    expect(addonActionLabel("addon_trial_started")).toBe("Trial started");
    expect(addonActionLabel("future_action")).toBe("future_action");
  });

  it("reads notices from the response instead of deciding entitlement", () => {
    const notices = addonNotices(view({
      baseSubscriptionStatus: "expired",
      includedInPlan: true,
      addonActive: false,
      subscription: {
        id: "sub-1",
        source: "purchased",
        status: "active",
        billingInterval: "quarterly",
        pricePaise: 27000,
        validFrom: "2026-01-01T00:00:00.000Z",
        validUntil: "2026-04-01T00:00:00.000Z",
      },
    }));
    expect(notices.map((notice) => notice.text)).toContain("Marketplace is unavailable because the base subscription is not active.");
    expect(notices.map((notice) => notice.text)).toContain("Included in the current plan.");
    expect(notices.map((notice) => notice.text)).not.toContain("Add-on period ended.");
  });

  it("shows the catalog price only when it differs from the purchased snapshot", () => {
    const same = view({
      purchasedSeparately: true,
      subscription: {
        id: "sub-1",
        source: "purchased",
        status: "active",
        billingInterval: "quarterly",
        pricePaise: 27000,
        validFrom: null,
        validUntil: null,
      },
      renewal: {
        billingInterval: "quarterly",
        pricePaise: 27000,
        validUntil: null,
        catalogPricePaise: 27000,
        catalogPriceAppliesToCurrentPeriod: false,
      },
    });
    expect(separateCatalogPrice(same)).toBeNull();
    expect(separateCatalogPrice({
      ...same,
      renewal: { ...same.renewal!, catalogPricePaise: 30000 },
    })).toBe(30000);
  });

  it("hides admin actions that the response does not allow", () => {
    expect(visibleAdminAddonActions(view())).toEqual(["assign", "complimentary"]);
    expect(visibleAdminAddonActions(view({ includedInPlan: true }))).toEqual([]);
    expect(visibleAdminAddonActions(view({
      subscription: {
        id: "sub-1",
        source: "purchased",
        status: "active",
        billingInterval: "monthly",
        pricePaise: 10000,
        validFrom: null,
        validUntil: null,
      },
      renewal: {
        billingInterval: "monthly",
        pricePaise: 10000,
        validUntil: null,
        catalogPricePaise: 12000,
        catalogPriceAppliesToCurrentPeriod: false,
      },
      addonActive: true,
    }))).toEqual(["renew", "suspend", "revoke"]);
    expect(visibleAdminAddonActions(view({
      pendingPayment: { id: "pay-1", billingInterval: "yearly", pricePaise: 100000 },
      trialAvailable: true,
    }))).toEqual(["mark-paid", "revoke", "trial"]);
    expect(visibleAdminAddonActions(view({
      subscription: {
        id: "sub-1",
        source: "trial",
        status: "suspended",
        billingInterval: null,
        pricePaise: null,
        validFrom: null,
        validUntil: "2026-02-01T00:00:00.000Z",
      },
    }))).toEqual(["reactivate", "revoke"]);
  });

  it("keeps mark paid, renew, reactivate, then assign as the forward action", () => {
    expect(primaryAdminAddonAction(["assign", "complimentary", "renew", "suspend"])).toBe("renew");
    expect(primaryAdminAddonAction(["mark-paid", "revoke", "trial"])).toBe("mark-paid");
    expect(primaryAdminAddonAction(["reactivate", "revoke"])).toBe("reactivate");
    expect(primaryAdminAddonAction(["assign", "complimentary"])).toBe("assign");
    expect(primaryAdminAddonAction(["suspend", "revoke", "trial"])).toBeNull();
  });

  it("lets the owner request only when every server field allows it", () => {
    expect(canRequestAddon(view())).toBe(true);
    expect(canRequestAddon(view({ includedInPlan: true }))).toBe(false);
    expect(canRequestAddon(view({ addonActive: true }))).toBe(false);
    expect(canRequestAddon(view({ gymStatus: "inactive" }))).toBe(false);
    expect(ownerPurchaseBlock(view({ gymStatus: "pending" }))).toBe("Marketplace add-on requires an active gym");
    expect(ownerPurchaseBlock(view({ baseSubscriptionStatus: "expired" }))).toBe(
      "Marketplace add-on requires an active base subscription",
    );
    expect(ownerPurchaseBlock(view({ includedInPlan: true, gymStatus: "pending" }))).toBeNull();
    expect(canRequestAddon(view({ catalog: null }))).toBe(false);
    expect(canRequestAddon(view({
      catalog: {
        monthlyPricePaise: 0,
        quarterlyPricePaise: 0,
        yearlyPricePaise: 0,
        trialDays: 0,
        isActive: false,
      },
    }))).toBe(false);
  });

  it("rejects a past complimentary end and keeps a future one", () => {
    expect(complimentaryExpiresAt("2000-01-01T00:00")).toEqual({ error: "Choose a future date and time." });
    expect(complimentaryExpiresAt("not-a-date")).toEqual({ error: "Choose a date and time." });
    const iso = complimentaryExpiresAt("2099-01-01T12:00");
    expect(typeof iso).toBe("string");
  });
});
