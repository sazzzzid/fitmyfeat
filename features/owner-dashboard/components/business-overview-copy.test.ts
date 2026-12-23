import { describe, expect, it } from "vitest";
import { activityDetail, activityTitle, distributionLabel, notificationLabel } from "@/features/owner-dashboard/components/business-overview-copy";
import type { GymOverviewActivity } from "@/features/owner-dashboard/types/gym-overview";

function activity(partial: Partial<GymOverviewActivity> & Pick<GymOverviewActivity, "kind">): GymOverviewActivity {
  return {
    id: "1",
    action: partial.action ?? partial.kind,
    createdAt: "2026-11-29T00:00:00.000Z",
    ...partial,
  };
}

describe("business overview copy", () => {
  it("names a missing product", () => {
    expect(distributionLabel(null)).toBe("No membership");
    expect(distributionLabel("Monthly")).toBe("Monthly");
  });

  it("labels the two notification kinds", () => {
    expect(notificationLabel("new_registrations")).toBe("New registrations");
    expect(notificationLabel("expiring_memberships")).toBe("Expiring memberships");
  });

  it("shows optional activity fields only when they are present", () => {
    expect(activityTitle(activity({ kind: "audit", action: "member_updated" }))).toBe("member_updated");
    expect(activityDetail(activity({ kind: "audit", action: "member_updated" }))).toBeNull();
    expect(activityDetail(activity({ kind: "audit", action: "member_updated", actorEmail: "owner@gym.test" }))).toBe(
      "owner@gym.test",
    );
    expect(activityTitle(activity({ kind: "member_registered", action: "member_registered" }))).toBe("Member registered");
    expect(activityTitle(activity({ kind: "member_registered", action: "member_registered", label: "Asha" }))).toBe("Asha");
    expect(activityTitle(activity({ kind: "membership_payment", action: "renew" }))).toBe("Membership renewed");
    expect(activityDetail(activity({ kind: "membership_payment", action: "renew" }))).toBeNull();
  });
});
