import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const activityKeys = {
  ownerMarketplaceReport: [...queryKeyRoots.gymMarketplace, "report"] as const,
  adminMarketplaceReport: [...queryKeyRoots.marketplace, "report"] as const,
  ownerMarketplaceAudit: [...queryKeyRoots.gymMarketplace, "audit"] as const,
  adminMarketplaceAudit: [...queryKeyRoots.marketplace, "audit"] as const,
  ownerNotifications: [...queryKeyRoots.gymMarketplace, "notifications"] as const,
  adminNotifications: [...queryKeyRoots.marketplace, "notifications"] as const,
};
