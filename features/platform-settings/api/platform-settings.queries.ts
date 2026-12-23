import { queryOptions } from "@tanstack/react-query";
import { getPlatformSettings } from "@/features/platform-settings/api/platform-settings.fetchers";
import { platformSettingsKeys } from "@/features/platform-settings/api/platform-settings.keys";

export function platformSettingsQuery() {
  return queryOptions({
    queryKey: platformSettingsKeys.platformSettings,
    queryFn: getPlatformSettings,
  });
}
