import { describe, expect, it } from "vitest";
import {
  actionRequiredItems,
  auditActivityPreview,
  countAction,
  countSupport,
  emphasizeCount,
  gymOverviewRows,
  gymStatusDetail,
  gymTotal,
  gymTotalLabel,
  pendingApprovalTitle,
  pendingAttention,
  subscriptionActiveCount,
  subscriptionIssueCount,
  subscriptionIssuesTitle,
} from "@/features/admin-dashboard/components/dashboard-summary";
import type { AuditEntry } from "@/features/audit-log";
import type { AdminSubscription } from "@/features/subscriptions";
import type { PlatformStats } from "@/features/admin-dashboard/types/dashboard";

const STATS: PlatformStats = {
  userCount: 4,
  setupInProgressCount: 1,
  pendingCount: 2,
  activeCount: 3,
};

function subscription(status: AdminSubscription["status"]): AdminSubscription {
  return {
    id: status,
    gymId: "g1",
    gymName: "Gym",
    ownerEmail: "owner@example.com",
    planName: "Pro",
    planCode: "pro",
    priceMonthlyPaise: 99900,
    currency: "INR",
    featureFlags: [],
    maxMembers: 100,
    maxStaff: 10,
    maxBranches: 1,
    status,
    currentPeriodStart: null,
    currentPeriodEnd: null,
    createdAt: "2025-01-01T00:00:00.000Z",
  };
}

const AUDIT: AuditEntry = {
  id: "e1",
  action: "staff_created",
  actorEmail: "admin@example.com",
  targetType: "staff",
  targetId: "s1",
  detail: { fullName: "Alex" },
  createdAt: "2025-01-01T12:00:00.000Z",
};

describe("gym totals", () => {
  it("sums the three gym statuses", () => {
    expect(gymTotal(STATS)).toBe(6);
    expect(gymTotalLabel(0)).toBe("No gyms");
    expect(gymTotalLabel(1)).toBe("1 gym");
    expect(gymTotalLabel(12)).toBe("12 gyms");
  });

  it("lists overview rows in status order", () => {
    expect(gymOverviewRows(STATS)).toEqual([
      { label: "Setup in progress", value: 1 },
      { label: "Pending", value: 2 },
      { label: "Active", value: 3 },
    ]);
  });
});

describe("action required", () => {
  it("builds pending and subscription actions when counts and routes exist", () => {
    const items = actionRequiredItems({
      pendingCount: 3,
      subscriptionIssues: 2,
      pendingHref: "/admin/gyms/pending",
      subscriptionsHref: "/admin/subscriptions",
    });
    expect(items).toHaveLength(2);
    expect(items[0]?.title).toBe("3 gyms are waiting for approval");
    expect(items[1]?.title).toBe("2 subscription issues");
  });

  it("is empty when there is nothing to do", () => {
    expect(
      actionRequiredItems({
        pendingCount: 0,
        subscriptionIssues: 0,
        pendingHref: "/admin/gyms/pending",
        subscriptionsHref: "/admin/subscriptions",
      }),
    ).toEqual([]);
  });

  it("pluralizes attention titles", () => {
    expect(pendingApprovalTitle(1)).toBe("1 gym is waiting for approval");
    expect(subscriptionIssuesTitle(1)).toBe("1 subscription issue");
  });
});

describe("gym status copy", () => {
  it("explains each status count", () => {
    expect(gymStatusDetail("pendingCount", 0)).toBe("0 gyms waiting for review");
    expect(gymStatusDetail("pendingCount", 1)).toBe("1 gym waiting for review");
    expect(gymStatusDetail("activeCount", 2)).toBe("2 approved gyms");
  });
});

describe("subscriptions", () => {
  it("counts active and trialing subscriptions", () => {
    const list = [subscription("active"), subscription("trialing"), subscription("expired")];
    expect(subscriptionActiveCount(list)).toBe(2);
  });

  it("counts pending payment and failed as issues", () => {
    const list = [subscription("pending_payment"), subscription("failed"), subscription("active")];
    expect(subscriptionIssueCount(list)).toBe(2);
  });
});

describe("audit preview", () => {
  const now = new Date("2025-01-02T12:00:00.000Z");

  it("sorts newest first and limits entries inside the range", () => {
    const older: AuditEntry = { ...AUDIT, id: "e0", createdAt: "2024-12-31T12:00:00.000Z" };
    const preview = auditActivityPreview([older, AUDIT], { range: "7d", now, limit: 1 });
    expect(preview).toHaveLength(1);
    expect(preview[0]?.id).toBe("e1");
    expect(preview[0]?.title).toBe("Staff created");
    expect(preview[0]?.detail).toContain("Alex");
  });

  it("drops events outside the selected window", () => {
    const preview = auditActivityPreview([AUDIT], { range: "today", now: new Date("2025-01-03T12:00:00.000Z") });
    expect(preview).toEqual([]);
  });
});

describe("legacy count copy", () => {
  it("uses the zero line only when the count is zero", () => {
    expect(countSupport("userCount", 0)).toBe("No accounts");
    expect(countSupport("userCount", 4)).toBe("Registered accounts");
  });

  it("names the link only when the card has a destination", () => {
    expect(countAction("userCount", "/admin/users")).toBe("View accounts");
    expect(countAction("pendingCount", "/admin/gyms/pending")).toBe("Review pending");
    expect(countAction("userCount", null)).toBeNull();
  });

  it("emphasizes only a pending count above zero", () => {
    expect(emphasizeCount("pendingCount", 1)).toBe(true);
    expect(emphasizeCount("pendingCount", 0)).toBe(false);
  });

  it("keeps the legacy pending attention sentence", () => {
    expect(pendingAttention(0)).toBeNull();
    expect(pendingAttention(2)).toBe("2 gyms are waiting for approval.");
  });
});