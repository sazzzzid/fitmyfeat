import type { MarketplaceGymStatus } from "@/features/marketplace/shared";

export type AddonBillingInterval = "monthly" | "quarterly" | "yearly";

export type AddonSource = "purchased" | "complimentary" | "trial";

export type AddonSubscriptionStatus =
  | "trialing"
  | "pending_payment"
  | "active"
  | "suspended"
  | "revoked"
  | "expired";

export type AddonBaseSubscriptionStatus =
  | "none"
  | "trialing"
  | "pending_payment"
  | "active"
  | "failed"
  | "expired"
  | "suspended";

export interface MarketplaceAddonCatalog {
  monthlyPrice: number;
  quarterlyPrice: number;
  yearlyPrice: number;
  trialDays: number;
  isActive: boolean;
}

export interface MarketplaceAddonSubscription {
  id: string;
  source: AddonSource;
  status: AddonSubscriptionStatus;
  billingInterval: AddonBillingInterval | null;
  price: number | null;
  validFrom: string | null;
  validUntil: string | null;
}

export interface MarketplaceAddonPendingPayment {
  id: string;
  billingInterval: AddonBillingInterval | null;
  price: number | null;
}

export interface MarketplaceAddonRenewal {
  billingInterval: AddonBillingInterval;
  price: number;
  validUntil: string | null;
  catalogPrice: number | null;
  catalogPriceAppliesToCurrentPeriod: false;
}

export interface MarketplaceAddonView {
  gymId: string;
  gymStatus: MarketplaceGymStatus;
  baseSubscriptionStatus: AddonBaseSubscriptionStatus;
  includedInPlan: boolean;
  purchasedSeparately: boolean;
  addonActive: boolean;
  catalog: MarketplaceAddonCatalog | null;
  subscription: MarketplaceAddonSubscription | null;
  pendingPayment: MarketplaceAddonPendingPayment | null;
  renewal: MarketplaceAddonRenewal | null;
  trialAvailable: boolean;
}

export interface MarketplaceAddonHistorySubscription {
  id: string;
  source: AddonSource;
  status: AddonSubscriptionStatus;
  billingInterval: AddonBillingInterval | null;
  price: number | null;
  validFrom: string | null;
  validUntil: string | null;
  createdAt: string;
}

export interface MarketplaceAddonHistoryChange {
  id: string;
  actorUserId: string;
  actorEmail: string;
  action: string;
  reason: string;
  createdAt: string;
}

export interface MarketplaceAddonHistory {
  subscriptions: MarketplaceAddonHistorySubscription[];
  changes: MarketplaceAddonHistoryChange[];
}

export interface CreateMarketplaceAddonBody {
  monthlyPrice: number;
  quarterlyPrice: number;
  yearlyPrice: number;
  trialDays?: number;
  reason: string;
}

export interface UpdateMarketplaceAddonBody {
  monthlyPrice?: number;
  quarterlyPrice?: number;
  yearlyPrice?: number;
  trialDays?: number;
  isActive?: boolean;
  reason: string;
}
