import { apiClient } from "@/lib/api/client";
import type { PlatformSettings, PlatformSettingsUpdate } from "@/features/platform-settings/types/platform-settings";

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const response = await apiClient.get<PlatformSettings>("/platform-settings");
  return response.data;
}

export async function updatePlatformSettings(body: PlatformSettingsUpdate): Promise<PlatformSettings> {
  const response = await apiClient.patch<PlatformSettings>("/platform-settings", body);
  return response.data;
}
