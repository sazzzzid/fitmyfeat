import { describe, expect, it } from "vitest";
import {
  canOfferUpiReservation,
  contactNumberError,
  imageKind,
  marketplaceImageError,
  payRequestBody,
  qrTestBody,
  sellerStatusLabel,
  shouldWarnUpiRetest,
  upiIdError,
} from "@/features/marketplace/seller/lib/seller";
import type { SellerProfile } from "@/features/marketplace/seller/types/marketplace-seller";

function profile(overrides: Partial<SellerProfile> = {}): SellerProfile {
  return {
    gymId: "gym-1",
    status: "active",
    guidance: "Use a bank-approved merchant UPI ID.",
    upiReservationsEnabled: true,
    authorizationRequired: false,
    qrUploaded: true,
    qrTested: true,
    qrTestResult: "match",
    qrMismatchConfirmed: false,
    upiId: "shop@bank",
    beneficiaryName: "North Gym",
    paymentInstruction: "Pay the gym.",
    ...overrides,
  };
}

describe("seller profile rules", () => {
  it("labels the lowercase statuses", () => {
    expect(sellerStatusLabel("not_configured")).toBe("Not configured");
    expect(sellerStatusLabel("pending_setup")).toBe("Pending setup");
    expect(sellerStatusLabel("active")).toBe("Active");
    expect(sellerStatusLabel("disabled")).toBe("Disabled");
  });

  it("checks the contact number and UPI id shape", () => {
    expect(contactNumberError("9876543210")).toBeNull();
    expect(contactNumberError("+91 98765 43210")).toBeNull();
    expect(contactNumberError("1234567")).not.toBeNull();
    expect(contactNumberError("abcdefghij")).not.toBeNull();
    expect(upiIdError(" shop@okicici ")).toBeNull();
    expect(upiIdError("shop")).not.toBeNull();
    expect(upiIdError("a@@bank")).not.toBeNull();
  });

  it("accepts only png, jpeg, and webp within 2 MB", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(imageKind(png)).toBe("png");
    expect(marketplaceImageError({ size: png.length, bytes: png })).toBeNull();
    expect(marketplaceImageError({ size: jpeg.length, bytes: jpeg })).toBeNull();
    expect(marketplaceImageError({ size: webp.length, bytes: webp })).toBeNull();
    expect(marketplaceImageError({ size: 4, bytes: new Uint8Array([0x47, 0x49, 0x46, 0x38]) })).not.toBeNull();
    expect(marketplaceImageError({ size: 2_000_001, bytes: png })).not.toBeNull();
  });

  it("offers UPI reservations only from the server flag and an allowed activity state", () => {
    expect(canOfferUpiReservation({ upiReservationsEnabled: true, activityAllowed: true })).toBe(true);
    expect(canOfferUpiReservation({ upiReservationsEnabled: false, activityAllowed: true })).toBe(false);
    expect(canOfferUpiReservation({ upiReservationsEnabled: true, activityAllowed: false })).toBe(false);
  });

  it("omits a blank paid UPI id and adds mismatch confirmation only when asked", () => {
    expect(payRequestBody("  ")).toEqual({});
    expect(payRequestBody(" other@bank ")).toEqual({ paidToUpi: "other@bank" });
    expect(qrTestBody({ confirmMismatch: false, authorize: false })).toEqual({ confirmScan: true });
    expect(qrTestBody({ confirmMismatch: true, authorize: true })).toEqual({
      confirmScan: true,
      confirmQrMismatch: true,
      authorize: true,
    });
  });

  it("warns to retest only when an active profile changes the payment fields", () => {
    const current = profile();
    expect(shouldWarnUpiRetest(current, { upiId: "new@bank", beneficiaryName: "North Gym", paymentInstruction: "Pay the gym." }, "pending_setup")).toBe(true);
    expect(shouldWarnUpiRetest(current, { upiId: "shop@bank", beneficiaryName: "North Gym", paymentInstruction: "Pay the gym." }, "active")).toBe(false);
    expect(shouldWarnUpiRetest(profile({ status: "pending_setup" }), { upiId: "new@bank", beneficiaryName: "North Gym", paymentInstruction: "Pay the gym." }, "pending_setup")).toBe(false);
  });
});
