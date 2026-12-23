"use client";

import { useQuery } from "@tanstack/react-query";
import { adminMarketplaceReportQuery, marketplaceAuditQuery, marketplaceNotificationsQuery, ownerMarketplaceReportQuery } from "@/features/marketplace/activity/api/activity.queries";

export function useMarketplaceAudit(scope: "owner" | "admin") {
  return useQuery(marketplaceAuditQuery(scope));
}

export function useMarketplaceNotifications(scope: "owner" | "admin") {
  return useQuery(marketplaceNotificationsQuery(scope));
}

export function useOwnerMarketplaceReport() {
  return useQuery(ownerMarketplaceReportQuery());
}

export function useAdminMarketplaceReport() {
  return useQuery(adminMarketplaceReportQuery());
}
