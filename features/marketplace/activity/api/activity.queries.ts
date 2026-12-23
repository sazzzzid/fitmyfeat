import { queryOptions } from "@tanstack/react-query";
import { getAdminMarketplaceAudit, getAdminMarketplaceReport, getAdminNotifications, getOwnerMarketplaceAudit, getOwnerMarketplaceReport, getOwnerNotifications } from "@/features/marketplace/activity/api/activity.fetchers";
import { activityKeys } from "@/features/marketplace/activity/api/activity.keys";

export function marketplaceAuditQuery(scope: "owner" | "admin") {
  return queryOptions({
    queryKey: scope === "owner" ? activityKeys.ownerMarketplaceAudit : activityKeys.adminMarketplaceAudit,
    queryFn: scope === "owner" ? getOwnerMarketplaceAudit : getAdminMarketplaceAudit,
  });
}

export function marketplaceNotificationsQuery(scope: "owner" | "admin") {
  return queryOptions({
    queryKey: scope === "owner" ? activityKeys.ownerNotifications : activityKeys.adminNotifications,
    queryFn: scope === "owner" ? getOwnerNotifications : getAdminNotifications,
  });
}

export function ownerMarketplaceReportQuery() {
  return queryOptions({
    queryKey: activityKeys.ownerMarketplaceReport,
    queryFn: getOwnerMarketplaceReport,
  });
}

export function adminMarketplaceReportQuery() {
  return queryOptions({
    queryKey: activityKeys.adminMarketplaceReport,
    queryFn: getAdminMarketplaceReport,
  });
}
