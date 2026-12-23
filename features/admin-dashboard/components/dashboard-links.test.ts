import { describe, expect, it } from "vitest";
import { dashboardHref } from "@/features/admin-dashboard/components/dashboard-links";
import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";

describe("dashboardHref", () => {
  it("links accounts and pending gyms when the permission is present", () => {
    const permissions: Permission[] = [PERMISSIONS.MANAGE_USERS, PERMISSIONS.REVIEW_GYMS];
    expect(dashboardHref("userCount", permissions)).toBe(ROUTES.adminUsers);
    expect(dashboardHref("pendingCount", permissions)).toBe(ROUTES.adminPendingReview);
  });

  it("leaves every count as text without the matching permission", () => {
    expect(dashboardHref("userCount", [])).toBeNull();
    expect(dashboardHref("pendingCount", [PERMISSIONS.MANAGE_USERS])).toBeNull();
    expect(dashboardHref("setupInProgressCount", [PERMISSIONS.VIEW_DASHBOARD])).toBeNull();
    expect(dashboardHref("activeCount", [PERMISSIONS.REVIEW_GYMS])).toBeNull();
  });
});
