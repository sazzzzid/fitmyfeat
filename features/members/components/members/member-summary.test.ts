import { describe, expect, it } from "vitest";
import { MEMBER_SUMMARY_CARDS, memberSummaryHref } from "@/features/members/components/members/member-summary";

describe("member summary cards", () => {
  it("opens the current list for total and does not invent a status", () => {
    expect(memberSummaryHref("current")).toBe("/owner/members");
  });

  it("uses status=expiring for expiring soon, not expiringSoon", () => {
    const card = MEMBER_SUMMARY_CARDS.find((item) => item.field === "expiringSoon");
    expect(card?.filter).toBe("expiring");
    expect(memberSummaryHref("expiring")).toBe("/owner/members?status=expiring");
    expect(memberSummaryHref("expiring")).not.toContain("expiringSoon");
  });

  it("opens each remaining list with its own status", () => {
    expect(memberSummaryHref("active")).toBe("/owner/members?status=active");
    expect(memberSummaryHref("expired")).toBe("/owner/members?status=expired");
    expect(memberSummaryHref("frozen")).toBe("/owner/members?status=frozen");
    expect(memberSummaryHref("none")).toBe("/owner/members?status=none");
    expect(memberSummaryHref("left")).toBe("/owner/members?status=left");
  });
});
