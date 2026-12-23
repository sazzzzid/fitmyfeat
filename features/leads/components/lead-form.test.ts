import { describe, expect, it } from "vitest";
import { leadCreate, leadPatch, LEAD_INVALID, publicEnquiryMessage, websiteEnquiry } from "@/features/leads/components/lead-form";
import { ApiError } from "@/lib/api/client";

describe("lead form", () => {
  it("stores an optional note and rejects a blank name", () => {
    expect(leadCreate({ fullName: "Asha", contact: "555", source: "walk_in", note: "Asked about mornings" })).toEqual({
      fullName: "Asha",
      contact: "555",
      source: "walk_in",
      note: "Asked about mornings",
    });
    expect(leadCreate({ fullName: " ", contact: "555", source: "manual", note: "" })).toEqual({ error: LEAD_INVALID });
  });

  it("requires a reason when the stage is lost", () => {
    expect(
      leadPatch(
        { fullName: "Asha", contact: "555", stage: "new", lostReason: null, memberId: null },
        { fullName: "Asha", contact: "555", stage: "lost", lostReason: "", memberId: "", clearMember: false },
      ),
    ).toEqual({ error: LEAD_INVALID });
  });

  it("accepts a website label and hides which website failure happened", () => {
    expect(websiteEnquiry({ subdomain: "asha-gym", fullName: "Asha", contact: "555", note: "" })).toEqual({
      subdomain: "asha-gym",
      fullName: "Asha",
      contact: "555",
    });
    expect(publicEnquiryMessage(new ApiError(404, "Website was not found"))).toBe("Website was not found");
    expect(publicEnquiryMessage(new ApiError(409, "Lead management requires an active gym"))).toBe("Website was not found");
    expect(publicEnquiryMessage(new ApiError(409, "Enquiries are closed"))).toBe("Enquiries are closed");
    expect(publicEnquiryMessage(new ApiError(409, "Trials are closed"))).toBe("Trials are closed");
  });
});
