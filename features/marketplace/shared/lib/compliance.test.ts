import { describe, expect, it } from "vitest";
import {
  expiryFromLocal,
  expiryWarning,
  foodListingIssue,
  foodListingMessage,
  fssaiLicenseError,
  normalizeFssaiLicense,
  PAYMENT_PROOF_PURPOSE,
} from "@/features/marketplace/shared/lib/compliance";

const now = new Date("2026-06-01T00:00:00.000Z");
const complete = {
  foodCompliance: true,
  manufacturer: "North Foods",
  batchNumber: "B1",
  fssaiLicense: null as string | null,
  expiryOn: "2026-12-01T00:00:00.000Z",
};

describe("marketplace compliance", () => {
  it("clears a blank license and stores letters and digits in uppercase", () => {
    expect(fssaiLicenseError("")).toBeNull();
    expect(fssaiLicenseError("abc12345")).toBeNull();
    expect(fssaiLicenseError("short")).not.toBeNull();
    expect(normalizeFssaiLicense("  ")).toBeNull();
    expect(normalizeFssaiLicense("abc12345")).toBe("ABC12345");
  });

  it("blocks an incomplete or expired food listing and leaves other products alone", () => {
    expect(foodListingIssue({ ...complete, foodCompliance: false, manufacturer: null, batchNumber: null, expiryOn: null }, null, now)).toBeNull();
    expect(foodListingIssue(complete, "SELLER12", now)).toBeNull();
    expect(foodListingIssue(complete, null, now)).toBe("missing");
    expect(foodListingIssue({ ...complete, fssaiLicense: "PRODUCT12", expiryOn: "2026-06-01T00:00:00.000Z" }, null, now)).toBe("expired");
    expect(foodListingMessage("missing")).toBe("Food product listing is not valid");
    expect(foodListingMessage("expired")).toBe("Food product is expired");
  });

  it("keeps the payment-proof sentence exact", () => {
    expect(PAYMENT_PROOF_PURPOSE).toBe(
      "The screenshot lets the gym compare the claim with its own bank credit. It is not proof that the payment arrived.",
    );
    expect(expiryFromLocal("2099-01-01T18:30")).toBe(new Date("2099-01-01T18:30").toISOString());
    expect(expiryFromLocal("2099-01-01")).toBeNull();
    const soon = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString();
    expect(expiryWarning(soon, now)).toBe("This expiry is within 7 days.");
    expect(expiryWarning("2099-01-01T00:00:00.000Z", now)).toBeNull();
  });
});
