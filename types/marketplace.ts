export type MarketplaceGymStatus =
  | "setup_in_progress"
  | "pending"
  | "active"
  | "inactive"
  | "suspended"
  | "archived";

export type MarketplaceActivationStatus = "enabled" | "disabled" | "suspended";

export type MarketplaceSubscriptionStatus =
  | "none"
  | "trialing"
  | "pending_payment"
  | "active"
  | "failed"
  | "expired"
  | "suspended";

export type MarketplaceProductStatus =
  | "draft"
  | "pending_review"
  | "approved"
  | "published"
  | "paused"
  | "out_of_stock"
  | "archived"
  | "suspended";

export interface ProductVariant {
  name: string;
  value: string;
}

export type MarketplaceReservationStatus =
  | "awaiting_payment"
  | "payment_under_review"
  | "payment_verified"
  | "ready_for_pickup"
  | "picked_up"
  | "cancelled"
  | "expired"
  | "payment_rejected"
  | "payment_mismatch"
  | "reconciliation_required"
  | "reserved"
  | "paid"
  | "fulfilled";

export interface MarketplaceSettings {
  enabled: boolean;
  advancePercent?: number;
}

export interface GymEligibility {
  gymId: string;
  gymName: string | null;
  gymStatus: MarketplaceGymStatus;
  permissionEnabled: boolean;
  ownerPermissionGranted: boolean;
  suspended: boolean;
  suspensionReason: string | null;
  addonActive: boolean;
  subscriptionStatus: MarketplaceSubscriptionStatus;
  activationStatus: MarketplaceActivationStatus;
  activityAllowed: boolean;
  productManagementAllowed: boolean;
  accessAllowed: boolean;
  restrictions: string[];
}

export interface GymEligibilityList {
  platformEnabled: boolean;
  gyms: GymEligibility[];
}

export interface GymEligibilityDetail extends GymEligibility {
  platformEnabled: boolean;
}

export interface MarketplaceHistoryEntry {
  id: string;
  gymId: string | null;
  actorUserId: string;
  actorEmail: string;
  action: string;
  reason: string;
  createdAt: string;
}

export interface MarketplaceHistory {
  entries: MarketplaceHistoryEntry[];
}

export interface MarketplaceCategory {
  id: string;
  name: string;
  isActive: boolean;
  requiresApproval?: boolean;
  restricted?: boolean;
  createdAt: string;
}

export interface MarketplaceCategoryList {
  categories: MarketplaceCategory[];
}

export interface MarketplaceProduct {
  id: string;
  gymId: string;
  categoryId: string;
  name: string;
  brand: string | null;
  description: string | null;
  sku: string | null;
  regularPricePaise: number;
  sellingPricePaise: number;
  nonDiscounted: boolean;
  quantity: number;
  availability: boolean;
  pickupLocation: string | null;
  variants: ProductVariant[];
  foodCompliance: boolean;
  manufacturer: string | null;
  batchNumber: string | null;
  fssaiLicense: string | null;
  expiryOn: string | null;
  status: MarketplaceProductStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceProductList {
  products: MarketplaceProduct[];
}

export type MarketplacePaymentMethod = "recorded" | "upi";

export interface MarketplaceReservation {
  id: string;
  gymId: string;
  productId: string;
  status: MarketplaceReservationStatus;
  paymentMethod?: MarketplacePaymentMethod;
  upiId?: string | null;
  beneficiaryName?: string | null;
  paymentInstruction?: string | null;
  returnPolicy?: string | null;
  grievanceContact?: string | null;
  businessName?: string | null;
  qrAvailable?: boolean;
  escalated?: boolean;
  reconciliationId?: string | null;
  reservationNumber?: string;
  memberId?: string;
  branchId?: string;
  quantity?: number;
  unitPricePaise?: number;
  totalPaise?: number;
  advancePercent?: number;
  advancePaise?: number;
  remainingPaise?: number;
  variantName?: string | null;
  variantValue?: string | null;
  termsAccepted?: boolean;
  paymentDeadline?: string | null;
  productName?: string | null;
  productSku?: string | null;
  regularPricePaise?: number | null;
  sellingPricePaise?: number | null;
  imageStoredNames?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketplaceReservationList {
  reservations: MarketplaceReservation[];
}

export interface GymMarketplaceConditions {
  platformEnabled: boolean;
  gymPermissionEnabled: boolean;
  addonActive: boolean;
  gymStatus: string;
  gymActive: boolean;
  ownerPermissionGranted: boolean;
  suspended: boolean;
}

export interface GymMarketplaceStatus {
  gymId: string;
  availability: boolean;
  subscriptionStatus: string;
  activationStatus: MarketplaceActivationStatus;
  suspensionReason: string | null;
  restrictions: string[];
  activityAllowed: boolean;
  productManagementAllowed: boolean;
  conditions: GymMarketplaceConditions;
  fulfilment: {
    products: MarketplaceProduct[];
    reservations: MarketplaceReservation[];
  };
}
