import { describe, expect, it } from "vitest";
import {
  adminCatalogRow,
  catalogActions,
  catalogStatusNote,
  needsReviewAgain,
  ownerCatalogRow,
  priceRuleError,
  selectableCategories,
  skuError,
  variantError,
} from "@/features/marketplace/catalog/lib/catalog";
import type { MarketplaceCategory } from "@/features/marketplace/shared";

function category(overrides: Partial<MarketplaceCategory> = {}): MarketplaceCategory {
  return { id: "cat-1", name: "Shirts", isActive: true, requiresApproval: false, restricted: false, createdAt: "2026-01-01T00:00:00.000Z", ...overrides };
}

describe("product catalog rules", () => {
  it("hides inactive and restricted categories from new products", () => {
    const categories = [
      category(),
      category({ id: "off", isActive: false }),
      category({ id: "blocked", restricted: true }),
    ];
    expect(selectableCategories(categories).map((item) => item.id)).toEqual(["cat-1"]);
    expect(selectableCategories(categories, "blocked").map((item) => item.id)).toEqual(["cat-1", "blocked"]);
  });

  it("checks the SKU, variants, and price rules", () => {
    expect(skuError("sku_1")).toBeNull();
    expect(skuError(".sku")).not.toBeNull();
    expect(variantError([{ name: "Flavour", value: "Mango" }, { name: "flavour", value: "Lime" }])).not.toBeNull();
    expect(variantError([{ name: "Size", value: "M" }])).toBeNull();
    expect(priceRuleError({ regularPrice: 90, sellingPrice: 90, nonDiscounted: false })).toBeNull();
    expect(priceRuleError({ regularPrice: 90, sellingPrice: 89.99, nonDiscounted: false })).toBeNull();
    expect(priceRuleError({ regularPrice: 90, sellingPrice: 100, nonDiscounted: false })).not.toBeNull();
    expect(priceRuleError({ regularPrice: 90, sellingPrice: 80, nonDiscounted: true })).not.toBeNull();
    expect(priceRuleError({ regularPrice: 0, sellingPrice: 90, nonDiscounted: false })).toBe("Product price is not valid");
    expect(priceRuleError({ regularPrice: 90.555, sellingPrice: 90, nonDiscounted: false })).toBe("Product price is not valid");
    expect(priceRuleError({ regularPrice: 21_474_836.48, sellingPrice: 90, nonDiscounted: false })).toBe("Product price is not valid");
  });

  it("chooses publish, review, resume, pause, and archive from the status", () => {
    expect(catalogActions({ status: "draft", quantity: 3 }, category())).toEqual([
      { action: "publish", label: "Publish" },
      { action: "archive", label: "Archive" },
    ]);
    expect(catalogActions({ status: "draft", quantity: 3 }, category({ requiresApproval: true }))).toEqual([
      { action: "submit", label: "Submit for review" },
      { action: "archive", label: "Archive" },
    ]);
    expect(catalogActions({ status: "approved", quantity: 3 }, category({ requiresApproval: true })).map((item) => item.label)).toContain("Publish");
    expect(catalogActions({ status: "pending_review", quantity: 3 }, category()).map((item) => item.action)).toEqual(["archive"]);
    expect(catalogActions({ status: "published", quantity: 3 }, category()).map((item) => item.action)).toEqual(["pause", "archive"]);
    expect(catalogActions({ status: "paused", quantity: 3 }, category()).map((item) => item.action)).toEqual(["resume", "archive"]);
    expect(catalogActions({ status: "out_of_stock", quantity: 3 }, category()).map((item) => item.action)).toEqual(["resume", "archive"]);
    expect(catalogActions({ status: "out_of_stock", quantity: 0 }, category()).map((item) => item.action)).toEqual(["archive"]);
    expect(catalogStatusNote({ status: "out_of_stock", quantity: 0, rejectionReason: null })).toContain("Add stock");
    expect(catalogActions({ status: "suspended", quantity: 3 }, category()).map((item) => item.action)).toEqual(["archive"]);
    expect(catalogActions({ status: "archived", quantity: 3 }, category())).toEqual([]);
    expect(catalogStatusNote({ status: "suspended", quantity: 3, rejectionReason: null })).toBe("Blocked by the platform.");
    expect(catalogStatusNote({ status: "draft", quantity: 3, rejectionReason: "Fix the claim." })).toBe("Fix the claim.");
  });

  it("keeps the first live action on the row and the rest in the menu", () => {
    expect(ownerCatalogRow([
      { action: "publish", label: "Publish" },
      { action: "archive", label: "Archive" },
    ])).toEqual({
      primary: { action: "publish", label: "Publish" },
      menu: [{ action: "archive", label: "Archive" }],
    });
    expect(ownerCatalogRow([
      { action: "submit", label: "Submit for review" },
      { action: "archive", label: "Archive" },
    ]).primary?.label).toBe("Submit for review");
    expect(ownerCatalogRow([
      { action: "pause", label: "Pause" },
      { action: "archive", label: "Archive" },
    ]).primary?.action).toBe("pause");
    expect(ownerCatalogRow([
      { action: "resume", label: "Resume" },
      { action: "archive", label: "Archive" },
    ]).primary?.action).toBe("resume");
    expect(ownerCatalogRow([{ action: "archive", label: "Archive" }])).toEqual({
      primary: null,
      menu: [{ action: "archive", label: "Archive" }],
    });
    expect(ownerCatalogRow([])).toEqual({ primary: null, menu: [] });
  });

  it("puts approve or reinstate on the admin row and leaves the other reviews in the menu", () => {
    expect(adminCatalogRow("pending_review")).toEqual({
      primary: { action: "approve", label: "Approve" },
      menu: [
        { action: "reject", label: "Reject" },
        { action: "suspend", label: "Suspend" },
        { action: "report", label: "Report" },
        { action: "documents", label: "Request documents" },
      ],
    });
    expect(adminCatalogRow("suspended")).toEqual({
      primary: { action: "reinstate", label: "Reinstate" },
      menu: [
        { action: "suspend", label: "Suspend" },
        { action: "report", label: "Report" },
        { action: "documents", label: "Request documents" },
      ],
    });
    expect(adminCatalogRow("archived")).toEqual({
      primary: null,
      menu: [
        { action: "report", label: "Report" },
        { action: "documents", label: "Request documents" },
      ],
    });
    for (const status of ["draft", "approved", "published", "paused", "out_of_stock"] as const) {
      expect(adminCatalogRow(status)).toEqual({
        primary: null,
        menu: [
          { action: "suspend", label: "Suspend" },
          { action: "report", label: "Report" },
          { action: "documents", label: "Request documents" },
        ],
      });
    }
  });

  it("asks for review again only when a reviewed product changes name, brand, or description", () => {
    expect(needsReviewAgain({
      previousStatus: "published",
      nextStatus: "pending_review",
      requiresApproval: true,
      changedReviewField: true,
    })).toBe(true);
    expect(needsReviewAgain({
      previousStatus: "published",
      nextStatus: "published",
      requiresApproval: true,
      changedReviewField: false,
    })).toBe(false);
  });
});
