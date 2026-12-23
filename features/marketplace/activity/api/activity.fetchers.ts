import { apiClient } from "@/lib/api/client";
import type {
  AdminMarketplaceReport,
  MarketplaceAuditEvent,
  MarketplaceNotification,
  OwnerMarketplaceReport,
} from "@/features/marketplace/activity/types/marketplace-activity";

export async function getOwnerMarketplaceReport(): Promise<OwnerMarketplaceReport> {
  const response = await apiClient.get<OwnerMarketplaceReport>("/gym-marketplace/reports");
  return response.data;
}

export async function getAdminMarketplaceReport(): Promise<AdminMarketplaceReport> {
  const response = await apiClient.get<AdminMarketplaceReport>("/marketplace/reports");
  return response.data;
}

export async function getOwnerMarketplaceAudit(): Promise<{ events: MarketplaceAuditEvent[] }> {
  const response = await apiClient.get<{ events: MarketplaceAuditEvent[] }>("/gym-marketplace/audit");
  return response.data;
}

export async function getAdminMarketplaceAudit(): Promise<{ events: MarketplaceAuditEvent[] }> {
  const response = await apiClient.get<{ events: MarketplaceAuditEvent[] }>("/marketplace/audit");
  return response.data;
}

export async function getOwnerNotifications(): Promise<{ notifications: MarketplaceNotification[] }> {
  const response = await apiClient.get<{ notifications: MarketplaceNotification[] }>("/gym-marketplace/notifications");
  return response.data;
}

export async function getAdminNotifications(): Promise<{ notifications: MarketplaceNotification[] }> {
  const response = await apiClient.get<{ notifications: MarketplaceNotification[] }>("/marketplace/notifications");
  return response.data;
}

export async function readOwnerNotification(id: string): Promise<MarketplaceNotification> {
  const response = await apiClient.post<MarketplaceNotification>(`/gym-marketplace/notifications/${id}/read`);
  return response.data;
}

export async function readAdminNotification(id: string): Promise<MarketplaceNotification> {
  const response = await apiClient.post<MarketplaceNotification>(`/marketplace/notifications/${id}/read`);
  return response.data;
}
