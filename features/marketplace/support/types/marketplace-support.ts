export type ProductRequestStatus =
  | "submitted"
  | "in_review"
  | "rejected"
  | "not_available"
  | "contact_member"
  | "quoted"
  | "product_available"
  | "closed";

export type CancellationReason =
  | "member_changed_mind"
  | "cannot_visit"
  | "no_longer_required"
  | "product_not_available"
  | "wrong_product"
  | "product_damaged"
  | "payment_issue"
  | "gym_cancelled"
  | "other";

export type CancellationStatus = "requested" | "in_review" | "approved" | "rejected";

export type RefundStatus = "requested" | "approved" | "rejected" | "refund_pending" | "refunded" | "failed";

export type RefundMethod = "cash" | "upi" | "card" | "other";

export type ComplaintCategory =
  | "payment_not_verified"
  | "incorrect_recipient"
  | "wrong_product"
  | "product_not_available"
  | "quality_issue"
  | "damaged_product"
  | "refund_not_received"
  | "owner_not_responding"
  | "description_mismatch"
  | "other";

export type ComplaintStatus = "submitted" | "investigating" | "escalated" | "resolved" | "closed";

export interface SupportImage {
  id: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface SupportNote {
  id: string;
  note: string;
  createdAt: string;
}

export interface ProductRequestSummary {
  id: string;
  requestNumber: string;
  memberId: string;
  memberName: string | null;
  productName: string;
  brand: string;
  quantity: number;
  status: ProductRequestStatus;
  escalated: boolean;
  flagged: boolean;
  productId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRequestDetail extends ProductRequestSummary {
  description: string;
  categoryLabel: string;
  variantLabel: string;
  budgetPaise: number | null;
  note: string | null;
  duplicateOfId: string | null;
  flagReason: string | null;
  images: SupportImage[];
  notes: SupportNote[];
}

export interface ProductRequestCreated extends ProductRequestSummary {
  possibleDuplicateRequestIds: string[];
}

export interface ProductRequestBody {
  memberId: string;
  productName: string;
  brand: string;
  description: string;
  categoryLabel: string;
  variantLabel: string;
  quantity: number;
  budgetPaise?: number;
  note?: string;
}

export interface MarketplaceRefund {
  id: string;
  advancePaise: number;
  amountPaise: number;
  method: string | null;
  transactionReference: string | null;
  refundedAt: string | null;
  note: string | null;
  status: RefundStatus;
  screenshotAvailable: boolean;
  createdAt: string;
}

export interface MarketplaceCancellation {
  id: string;
  requestNumber: string;
  reservationId: string;
  memberId: string | null;
  reason: CancellationReason;
  note: string | null;
  status: CancellationStatus;
  escalated: boolean;
  createdAt: string;
  updatedAt: string;
  refund: MarketplaceRefund | null;
}

export interface MarketplaceComplaint {
  id: string;
  gymId: string;
  ticketNumber: string;
  memberId: string;
  reservationId: string | null;
  category: ComplaintCategory;
  description: string;
  status: ComplaintStatus;
  assignedUserId: string;
  resolution: string | null;
  escalated: boolean;
  acknowledgedAt: string | null;
  acknowledgementDueAt: string | null;
  resolutionDueAt: string | null;
  acknowledgementOverdue: boolean;
  resolutionOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RefundUpdate {
  status: RefundStatus;
  confirmTransfer?: true;
  amountPaise?: number;
  method?: RefundMethod;
  transactionReference?: string;
  refundedAt?: string;
  reason?: string;
  note?: string;
}
