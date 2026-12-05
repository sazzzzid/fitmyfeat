export type SellerProfileStatus = "not_configured" | "pending_setup" | "active" | "disabled";

export type QrTestResult = "match" | "mismatch" | "unverified";

export interface SellerProfile {
  gymId: string;
  status: SellerProfileStatus;
  guidance: string;
  upiReservationsEnabled: boolean;
  authorizationRequired: boolean;
  qrUploaded: boolean;
  qrTested: boolean;
  qrTestResult: QrTestResult | null;
  qrMismatchConfirmed: boolean;
  sellerDisplayName?: string;
  businessName?: string;
  contactNumber?: string;
  address?: string;
  upiId?: string;
  beneficiaryName?: string;
  paymentInstruction?: string;
  pickupLocation?: string;
  pickupTiming?: string;
  returnPolicy?: string;
  grievanceContact?: string;
  fssaiLicense?: string | null;
}

export interface SellerProfileBody {
  sellerDisplayName: string;
  businessName: string;
  contactNumber: string;
  address: string;
  upiId: string;
  beneficiaryName: string;
  paymentInstruction: string;
  pickupLocation: string;
  pickupTiming: string;
  returnPolicy: string;
  grievanceContact: string;
  fssaiLicense: string | null;
  authorize?: true;
}

export interface QrTestBody {
  confirmScan: true;
  confirmQrMismatch?: true;
  authorize?: true;
}

export interface ReconciliationCase {
  id: string;
  reservationId: string;
  expectedUpi: string;
  paidToUpi: string;
  status: "open";
  createdAt: string;
}

export interface ReconciliationList {
  cases: ReconciliationCase[];
}
