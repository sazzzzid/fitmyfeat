import { describe, expect, it } from "vitest";
import { addonCatalogSchema, catalogCreateBody, catalogPatch } from "@/features/marketplace/addon/components/addon-form";
import type { MarketplaceAddonCatalog } from "@/features/marketplace/addon/types/marketplace-addon";

const current: MarketplaceAddonCatalog = {
  monthlyPricePaise: 10000,
  quarterlyPricePaise: 27000,
  yearlyPricePaise: 100000,
  trialDays: 0,
  isActive: true,
};

const values = {
  monthlyRupees: "100",
  quarterlyRupees: "270",
  yearlyRupees: "1000",
  trialDays: "0",
  isActive: true,
  reason: " Update the quarterly price ",
};

describe("marketplace add-on catalog form", () => {
  it("turns rupees into whole paise", () => {
    expect(catalogCreateBody({ ...values, quarterlyRupees: "270" }).quarterlyPricePaise).toBe(27000);
    expect(catalogCreateBody({ ...values, monthlyRupees: "0" }).monthlyPricePaise).toBe(0);
    expect(catalogCreateBody(values).reason).toBe("Update the quarterly price");
  });

  it("rejects a blank price, a float paise value, and a trial over 365 days", () => {
    expect(addonCatalogSchema.safeParse({ ...values, monthlyRupees: "" }).success).toBe(false);
    expect(addonCatalogSchema.safeParse({ ...values, yearlyRupees: "10.999" }).success).toBe(false);
    expect(addonCatalogSchema.safeParse({ ...values, trialDays: "366" }).success).toBe(false);
    expect(addonCatalogSchema.safeParse({ ...values, trialDays: "0", reason: "ok" }).success).toBe(true);
  });

  it("sends only the prices and availability that changed", () => {
    expect(catalogPatch(current, values)).toEqual({ error: "Change a price, the trial length, or availability." });
    expect(catalogPatch(current, { ...values, quarterlyRupees: "300", isActive: false })).toEqual({
      quarterlyPricePaise: 30000,
      isActive: false,
      reason: "Update the quarterly price",
    });
  });
});
