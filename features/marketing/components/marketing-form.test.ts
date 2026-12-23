import { describe, expect, it } from "vitest";
import { birthdayDate, couponCreate, MARKETING_INVALID, pointsChange } from "@/features/marketing/components/marketing-form";

describe("marketing forms", () => {
  it("stores a coupon code in uppercase and rejects a zero point change", () => {
    expect(couponCreate({ code: "save10", percentOff: "10", maxUses: "" })).toEqual({ code: "SAVE10", percentOff: 10 });
    expect(pointsChange("0")).toEqual({ error: MARKETING_INVALID });
  });

  it("rejects February 31", () => {
    expect(birthdayDate("2", "31")).toEqual({ error: MARKETING_INVALID });
    expect(birthdayDate("2", "29")).toEqual({ month: 2, day: 29 });
  });
});
