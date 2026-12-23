import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import type { PlatformStats } from "@/features/admin-dashboard/types/dashboard";

export function dashboardHref(key: keyof PlatformStats, permissions: readonly Permission[]): string | null {
  if (key === "userCount" && permissions.includes(PERMISSIONS.MANAGE_USERS)) {
    return ROUTES.adminUsers;
  }
  if (key === "pendingCount" && permissions.includes(PERMISSIONS.REVIEW_GYMS)) {
    return ROUTES.adminPendingReview;
  }
  return null;
}
