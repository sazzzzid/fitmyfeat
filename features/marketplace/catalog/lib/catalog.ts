import { hasAtMostTwoDecimals, MAX_RUPEES, sameRupees } from "@/lib/format";
import type {
  MarketplaceCategory,
  MarketplaceProduct,
  MarketplaceProductStatus,
  ProductVariant,
} from "@/features/marketplace/shared";

export const REVIEW_AGAIN_MESSAGE =
  "This edit needs review again. New reservations are paused until it is approved and published.";

export const ARCHIVE_MESSAGE =
  "Archiving stops new reservations. Existing reservations keep the product details from when they were reserved.";

const SKU = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function selectableCategories(categories: readonly MarketplaceCategory[], currentId = ""): MarketplaceCategory[] {
  return categories.filter((category) => category.id === currentId || (category.isActive && category.restricted !== true));
}

export function skuError(value: string): string | null {
  const sku = value.trim();
  if (!SKU.test(sku)) {
    return "Enter a SKU of 1 to 64 characters. Start with a letter or number, then use letters, numbers, . _ or -.";
  }
  return null;
}

export function variantError(variants: readonly ProductVariant[]): string | null {
  if (variants.length > 12) {
    return "Use at most 12 variants.";
  }
  const names = new Set<string>();
  for (const variant of variants) {
    const name = variant.name.trim();
    const value = variant.value.trim();
    if (name.length < 1 || name.length > 40 || value.length < 1 || value.length > 40) {
      return "Variant name and value must be 1 to 40 characters.";
    }
    const key = name.toLowerCase();
    if (names.has(key)) {
      return "Variant names must be unique.";
    }
    names.add(key);
  }
  return null;
}

/** Prices are rupees: more than zero, at most ₹21,474,836.47, with up to 2 decimals. */
export function priceRuleError(input: { regularPrice: number; sellingPrice: number; nonDiscounted: boolean }): string | null {
  if (!validPrice(input.regularPrice) || !validPrice(input.sellingPrice)) {
    return "Product price is not valid";
  }
  if (input.nonDiscounted && !sameRupees(input.regularPrice, input.sellingPrice)) {
    return "Not a discounted price, so the two prices must match.";
  }
  if (!input.nonDiscounted && input.sellingPrice > input.regularPrice) {
    return "Selling price must be less than or equal to the regular price.";
  }
  return null;
}

function validPrice(value: number): boolean {
  return Number.isFinite(value) && value >= 0.01 && value <= MAX_RUPEES && hasAtMostTwoDecimals(value);
}

export type CatalogAction = "publish" | "submit" | "resume" | "pause" | "archive";

export const ADD_STOCK_FIRST_MESSAGE = "Out of stock with no units. Add stock in Inventory Management before it can come back.";

/** An out-of-stock product with no units stays out of stock even when availability is turned on. */
export function outOfStockWithNoUnits(product: Pick<MarketplaceProduct, "status" | "quantity">): boolean {
  return product.status === "out_of_stock" && product.quantity <= 0;
}

export function catalogActions(
  product: Pick<MarketplaceProduct, "status" | "quantity">,
  category: Pick<MarketplaceCategory, "requiresApproval"> | undefined,
): { action: CatalogAction; label: string }[] {
  const actions: { action: CatalogAction; label: string }[] = [];
  if (product.status === "paused" || (product.status === "out_of_stock" && !outOfStockWithNoUnits(product))) {
    actions.push({ action: "resume", label: "Resume" });
  } else if (product.status === "draft" || product.status === "approved") {
    const review = category?.requiresApproval === true && product.status === "draft";
    actions.push(review ? { action: "submit", label: "Submit for review" } : { action: "publish", label: "Publish" });
  }
  if (product.status === "published") {
    actions.push({ action: "pause", label: "Pause" });
  }
  if (product.status !== "archived") {
    actions.push({ action: "archive", label: "Archive" });
  }
  return actions;
}

export function catalogStatusNote(product: Pick<MarketplaceProduct, "status" | "rejectionReason" | "quantity">): string | null {
  if (outOfStockWithNoUnits(product)) {
    return ADD_STOCK_FIRST_MESSAGE;
  }
  if (product.status === "pending_review") {
    return "Waiting for review.";
  }
  if (product.status === "suspended") {
    return "Blocked by the platform.";
  }
  if (product.status === "archived") {
    return "Archived. It cannot be reserved.";
  }
  if (product.status === "draft" && product.rejectionReason) {
    return product.rejectionReason;
  }
  return null;
}

export function needsReviewAgain(input: {
  previousStatus: MarketplaceProductStatus;
  nextStatus: MarketplaceProductStatus;
  requiresApproval: boolean;
  changedReviewField: boolean;
}): boolean {
  const reviewed = input.previousStatus === "published" || input.previousStatus === "approved" || input.previousStatus === "paused";
  return input.requiresApproval && input.changedReviewField && reviewed && input.nextStatus === "pending_review";
}

export type CatalogRowAction = { action: CatalogAction; label: string };

export function ownerCatalogRow(actions: readonly CatalogRowAction[]): { primary: CatalogRowAction | null; menu: CatalogRowAction[] } {
  const primaryIndex = actions.findIndex((item) => item.action !== "archive");
  if (primaryIndex === -1) {
    return { primary: null, menu: [...actions] };
  }
  return {
    primary: actions[primaryIndex] ?? null,
    menu: actions.filter((_, index) => index !== primaryIndex),
  };
}

export type AdminCatalogReview = "approve" | "reject" | "suspend" | "reinstate" | "report" | "documents";

const ADMIN_REVIEW_LABEL: Record<AdminCatalogReview, string> = {
  approve: "Approve",
  reject: "Reject",
  suspend: "Suspend",
  reinstate: "Reinstate",
  report: "Report",
  documents: "Request documents",
};

function adminReview(action: AdminCatalogReview): { action: AdminCatalogReview; label: string } {
  return { action, label: ADMIN_REVIEW_LABEL[action] };
}

export function adminCatalogRow(status: MarketplaceProductStatus): {
  primary: { action: AdminCatalogReview; label: string } | null;
  menu: { action: AdminCatalogReview; label: string }[];
} {
  const tail: AdminCatalogReview[] = ["report", "documents"];
  if (status === "pending_review") {
    const menu: AdminCatalogReview[] = ["reject", "suspend", "report", "documents"];
    return { primary: adminReview("approve"), menu: menu.map(adminReview) };
  }
  if (status === "suspended") {
    const menu: AdminCatalogReview[] = ["suspend", "report", "documents"];
    return { primary: adminReview("reinstate"), menu: menu.map(adminReview) };
  }
  if (status === "archived") {
    return { primary: null, menu: tail.map(adminReview) };
  }
  const menu: AdminCatalogReview[] = ["suspend", "report", "documents"];
  return { primary: null, menu: menu.map(adminReview) };
}

export function sameVariants(left: readonly ProductVariant[], right: readonly ProductVariant[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((variant, index) => variant.name.trim() === right[index]?.name.trim() && variant.value.trim() === right[index]?.value.trim());
}
