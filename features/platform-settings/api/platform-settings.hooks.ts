"use client";

import { useQuery } from "@tanstack/react-query";
import { platformSettingsQuery } from "@/features/platform-settings/api/platform-settings.queries";

export function usePlatformSettings() {
  return useQuery(platformSettingsQuery());
}
