import type { MarketplaceReservationStatus } from "@/features/marketplace/shared";

export type BankStatus = "credited" | "pending" | "failed";

export type ReconciliationKind = "wrong_account" | "duplicate_payment" | "mistaken_approval";

export interface PaymentAttempt {
  id: string;
  attemptNumber: number;
  amount: number | null;
  utr: string | null;
  paidAt: string | null;
  payerUpi: string | null;
  paidToUpi: string | null;
  comment: string | null;
  reviewState: string;
  rejectionReason: string | null;
  duplicateUtr: boolean;
  duplicateScreenshot: boolean;
  utrMissing: boolean;
  screenshotAvailable: boolean;
  lastBankStatus: string | null;
  createdAt: string;
}

export interface PaymentNote {
  id: string;
  note: string;
  createdAt: string;
}

export interface PaymentReconciliation {
  id: string;
  expectedUpi: string;
  paidToUpi: string;
  status: string;
  kind: string;
  createdAt: string;
}

/** One open review. The queue does not include payments that are still awaiting the member. */
export interface PaymentQueueItem {
  reservationId: string;
  reservationNumber: string;
  memberId: string | null;
  memberName: string | null;
  productId: string;
  productName: string | null;
  status: MarketplaceReservationStatus;
  reviewState: string | null;
  expectedAmount: number;
  reportedAmount: number | null;
  amountMatches: boolean;
  utr: string | null;
  utrMissing: boolean;
  paidToUpi: string | null;
  duplicateUtr: boolean;
  duplicateScreenshot: boolean;
  lastBankStatus: string | null;
  screenshotAvailable: boolean;
  escalated: boolean;
  submittedAt: string | null;
}

export interface PaymentVerification extends PaymentQueueItem {
  upiId: string | null;
  beneficiaryName: string | null;
  paymentInstruction: string | null;
  comment: string | null;
  payerUpi: string | null;
  paidAt: string | null;
  attempts: PaymentAttempt[];
  notes: PaymentNote[];
  reconciliations: PaymentReconciliation[];
}

export interface PaymentVerificationList {
  verifications: PaymentQueueItem[];
}

export interface AdminPaymentQueueItem extends PaymentQueueItem {
  gymId: string;
  gymName: string | null;
}

/** `amount` is rupees with up to 2 decimals. Empty UTR and comment are omitted, not sent as blank strings. */
export interface ManualUpiSubmission {
  amount: number;
  paidAt: string;
  payerUpi: string;
  paidToUpi: string;
  utr?: string;
  comment?: string;
  idempotencyKey: string;
}
