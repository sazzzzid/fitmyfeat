import { describe, expect, it } from "vitest";
import { sellerProfileBody, sellerProfileSchema } from "@/features/marketplace/seller/components/seller-form";

const values = {
  sellerDisplayName: " North Gym ",
  businessName: "North Gym",
  contactNumber: "9876543210",
  address: "12 Market Road",
  upiId: "Shop@Bank",
  beneficiaryName: "North Gym",
  paymentInstruction: "Pay this UPI ID.",
  pickupLocation: "Front desk",
  pickupTiming: "9 to 6",
  returnPolicy: "No returns.",
  grievanceContact: "desk@north.example",
  fssaiLicense: " ab12cd34 ",
};

describe("seller profile form", () => {
  it("trims the body and adds authorize only when the profile requires it", () => {
    expect(sellerProfileSchema.safeParse(values).success).toBe(true);
    expect(sellerProfileBody(values, false).upiId).toBe("Shop@Bank");
    expect(sellerProfileBody(values, false).sellerDisplayName).toBe("North Gym");
    expect(sellerProfileBody(values, false).authorize).toBeUndefined();
    expect(sellerProfileBody(values, false).fssaiLicense).toBe("AB12CD34");
    expect(sellerProfileBody({ ...values, fssaiLicense: "  " }, false).fssaiLicense).toBeNull();
    expect(sellerProfileBody(values, true).authorize).toBe(true);
  });

  it("rejects an empty field and a short contact number", () => {
    expect(sellerProfileSchema.safeParse({ ...values, address: "   " }).success).toBe(false);
    expect(sellerProfileSchema.safeParse({ ...values, contactNumber: "12345" }).success).toBe(false);
    expect(sellerProfileSchema.safeParse({ ...values, upiId: "not-a-upi" }).success).toBe(false);
    expect(sellerProfileSchema.safeParse({ ...values, fssaiLicense: "short" }).success).toBe(false);
    expect(sellerProfileSchema.safeParse({ ...values, fssaiLicense: "" }).success).toBe(true);
  });
});
