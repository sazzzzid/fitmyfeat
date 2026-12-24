import { sameRupees } from "@/lib/format";
import { formatMarketplaceTime, marketplaceWords } from "@/features/marketplace/shared";
import type {
  AddonBillingInterval,
  MarketplaceAddonCatalog,
  MarketplaceAddonView,
} from "@/features/marketplace/addon/types/marketplace-addon";

export const ADDON_INTERVALS = ["monthly", "quarterly", "yearly"] as const satisfies readonly AddonBillingInterval[];

const ACTION_LABELS: Record<string, string> = {
  addon_catalog_created: "Catalog created",
  addon_catalog_updated: "Catalog updated",
  addon_assigned: "Add-on assigned",
  addon_requested: "Add-on requested",
  addon_marked_paid: "Add-on marked paid",
  addon_renewed: "Add-on renewed",
  addon_suspended: "Add-on suspended",
  addon_reactivated: "Add-on reactivated",
  addon_revoked: "Add-on revoked",
  addon_complimentary_granted: "Complimentary add-on granted",
  addon_trial_started: "Trial started",
};

export function addonActionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function catalogIntervalPrice(catalog: MarketplaceAddonCatalog, interval: AddonBillingInterval): number {
  if (interval === "monthly") {
    return catalog.monthlyPrice;
  }
  if (interval === "quarterly") {
    return catalog.quarterlyPrice;
  }
  return catalog.yearlyPrice;
}

export function baseSubscriptionBlocksMarketplace(status: MarketplaceAddonView["baseSubscriptionStatus"]): boolean {
  return status === "expired" || status === "failed" || status === "suspended" || status === "pending_payment" || status === "none";
}

export interface AddonNotice {
  id: string;
  text: string;
}

export function formatAddonWhen(value: string | null): string {
  if (value === null || value.length === 0) {
    return "Not set";
  }
  return formatMarketplaceTime(value);
}

/** Lines taken from the response fields. This does not decide entitlement. */
export function addonNotices(view: MarketplaceAddonView): AddonNotice[] {
  const notices: AddonNotice[] = [];
  if (baseSubscriptionBlocksMarketplace(view.baseSubscriptionStatus)) {
    notices.push({
      id: "base",
      text: "Marketplace is unavailable because the base subscription is not active.",
    });
  }
  if (view.includedInPlan && !view.purchasedSeparately) {
    notices.push({ id: "included", text: "Included in the current plan." });
  }
  if (view.purchasedSeparately) {
    notices.push({ id: "purchased", text: "Purchased separately." });
  }
  if (view.catalog === null) {
    notices.push({ id: "no-catalog", text: "Marketplace add-on is not offered yet." });
  } else if (!view.catalog.isActive) {
    notices.push({ id: "catalog-off", text: "Not available to new customers." });
  }
  const subscription = view.subscription;
  if (subscription?.status === "expired") {
    notices.push({ id: "ended", text: "Add-on period ended." });
  }
  if (subscription?.source === "complimentary") {
    notices.push({
      id: "complimentary",
      text: subscription.validUntil
        ? `Complimentary until ${formatAddonWhen(subscription.validUntil)}.`
        : "Complimentary.",
    });
  }
  if (subscription?.source === "trial") {
    notices.push({
      id: "trial",
      text: subscription.validUntil ? `Trial until ${formatAddonWhen(subscription.validUntil)}.` : "Trial.",
    });
  }
  if (subscription?.status === "suspended") {
    notices.push({ id: "suspended", text: "Add-on suspended." });
  }
  if (subscription?.status === "revoked") {
    notices.push({ id: "revoked", text: "Add-on revoked." });
  }
  if (view.pendingPayment !== null) {
    notices.push({ id: "pending", text: "Payment pending." });
  }
  return notices;
}

/** Catalog price to show beside a purchased period. Null when it matches the snapshotted price or is absent. */
export function separateCatalogPrice(view: MarketplaceAddonView): number | null {
  if (!view.purchasedSeparately) {
    return null;
  }
  const actual = view.subscription?.price;
  const catalogPrice = view.renewal?.catalogPrice;
  if (actual === null || actual === undefined || catalogPrice === null || catalogPrice === undefined) {
    return null;
  }
  return sameRupees(catalogPrice, actual) ? null : catalogPrice;
}

const ASSIGN_HIDDEN = new Set(["active", "trialing", "suspended"]);

export type AdminAddonAction =
  | "assign"
  | "complimentary"
  | "mark-paid"
  | "renew"
  | "suspend"
  | "reactivate"
  | "revoke"
  | "trial";

export function visibleAdminAddonActions(view: MarketplaceAddonView): AdminAddonAction[] {
  const status = view.subscription?.status ?? null;
  const hideAssign = view.includedInPlan || view.pendingPayment !== null || (status !== null && ASSIGN_HIDDEN.has(status));
  const openPeriod = status === "active" || status === "trialing";
  const actions: AdminAddonAction[] = [];
  if (!hideAssign) {
    actions.push("assign", "complimentary");
  }
  if (view.pendingPayment !== null) {
    actions.push("mark-paid");
  }
  if (
    view.subscription?.source === "purchased" &&
    (status === "active" || status === "expired") &&
    view.pendingPayment === null &&
    view.renewal !== null
  ) {
    actions.push("renew");
  }
  if (openPeriod) {
    actions.push("suspend");
  }
  if (status === "suspended") {
    actions.push("reactivate");
  }
  if (view.pendingPayment !== null || openPeriod || status === "suspended") {
    actions.push("revoke");
  }
  if (view.trialAvailable) {
    actions.push("trial");
  }
  return actions;
}

const FORWARD_ADDON_ACTIONS: readonly AdminAddonAction[] = ["mark-paid", "renew", "reactivate", "assign"];

export function primaryAdminAddonAction(actions: readonly AdminAddonAction[]): AdminAddonAction | null {
  return FORWARD_ADDON_ACTIONS.find((action) => actions.includes(action)) ?? null;
}

export function canRequestAddon(view: MarketplaceAddonView): boolean {
  return (
    view.catalog !== null &&
    view.catalog.isActive &&
    !view.includedInPlan &&
    view.pendingPayment === null &&
    !view.addonActive &&
    view.gymStatus === "active" &&
    (view.baseSubscriptionStatus === "active" || view.baseSubscriptionStatus === "trialing")
  );
}

/** Shown instead of posting. Included, missing, and inactive catalog are already in the notices. */
export function ownerPurchaseBlock(view: MarketplaceAddonView): string | null {
  if (view.catalog === null || !view.catalog.isActive || view.includedInPlan) {
    return null;
  }
  if (view.gymStatus !== "active") {
    return "Marketplace add-on requires an active gym";
  }
  if (view.baseSubscriptionStatus !== "active" && view.baseSubscriptionStatus !== "trialing") {
    return "Marketplace add-on requires an active base subscription";
  }
  return null;
}

export function complimentaryExpiresAt(value: string): string | { error: string } {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { error: "Choose a date and time." };
  }
  if (date.getTime() <= Date.now()) {
    return { error: "Choose a future date and time." };
  }
  return date.toISOString();
}

export function intervalLabel(interval: AddonBillingInterval | null): string {
  return interval === null ? "Not set" : marketplaceWords(interval);
}
