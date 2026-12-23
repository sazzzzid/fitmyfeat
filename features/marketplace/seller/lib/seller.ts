import type { QrTestBody, SellerProfile, SellerProfileStatus } from "@/features/marketplace/seller/types/marketplace-seller";

export const MAX_MARKETPLACE_IMAGE_BYTES = 2_000_000;

export const UPI_RETEST_MESSAGE =
  "UPI details changed. The QR test was cleared and the profile is pending setup. Reservations already created keep their payment instructions.";

export const PAUSE_UPI_MESSAGE =
  "New UPI reservations stop. The profile is not deleted. Existing reservations keep their payment instructions and can still be fulfilled.";

export const RECONCILIATION_MESSAGE =
  "Payment recorded. This was sent to a different UPI id, so a reconciliation case was opened. The original payment instructions were kept.";

const STATUS_LABELS: Record<SellerProfileStatus, string> = {
  not_configured: "Not configured",
  pending_setup: "Pending setup",
  active: "Active",
  disabled: "Disabled",
};

export function sellerStatusLabel(status: SellerProfileStatus): string {
  return STATUS_LABELS[status];
}

export function contactNumberError(value: string): string | null {
  const text = value.trim();
  if (text.length < 8 || text.length > 20 || !/^[0-9+\-() ]+$/.test(text)) {
    return "Enter a contact number of 8 to 20 characters.";
  }
  const digits = text.replace(/\D/g, "").length;
  if (digits < 8) {
    return "Enter at least 8 digits.";
  }
  return null;
}

export function upiIdError(value: string): string | null {
  const text = value.trim();
  if (!/^[^@\s]+@[^@\s]+$/.test(text)) {
    return "Enter a UPI ID like name@bank.";
  }
  return null;
}

export function imageKind(bytes: Uint8Array): "png" | "jpeg" | "webp" | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export function marketplaceImageError(input: { size: number; bytes: Uint8Array }): string | null {
  if (input.size > MAX_MARKETPLACE_IMAGE_BYTES || input.size < 1 || imageKind(input.bytes) === null) {
    return "Use a PNG, JPEG, or WEBP image up to 2 MB.";
  }
  return null;
}

export async function readMarketplaceImage(file: File): Promise<Uint8Array> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return bytes;
}

export function canOfferUpiReservation(input: { upiReservationsEnabled: boolean; activityAllowed: boolean }): boolean {
  return input.upiReservationsEnabled === true && input.activityAllowed === true;
}

export function payRequestBody(paidToUpi: string): { paidToUpi: string } | Record<string, never> {
  const value = paidToUpi.trim();
  return value.length > 0 ? { paidToUpi: value } : {};
}

export function qrTestBody(input: { confirmMismatch: boolean; authorize: boolean }): QrTestBody {
  const body: QrTestBody = { confirmScan: true };
  if (input.confirmMismatch) {
    body.confirmQrMismatch = true;
  }
  if (input.authorize) {
    body.authorize = true;
  }
  return body;
}

export function shouldWarnUpiRetest(
  previous: Pick<SellerProfile, "status" | "upiId" | "beneficiaryName" | "paymentInstruction">,
  next: { upiId: string; beneficiaryName: string; paymentInstruction: string },
  responseStatus: SellerProfileStatus,
): boolean {
  if (previous.status !== "active" || responseStatus !== "pending_setup") {
    return false;
  }
  return (
    (previous.upiId ?? "") !== next.upiId ||
    (previous.beneficiaryName ?? "") !== next.beneficiaryName ||
    (previous.paymentInstruction ?? "") !== next.paymentInstruction
  );
}
