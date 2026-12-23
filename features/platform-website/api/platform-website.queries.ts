import { queryOptions } from "@tanstack/react-query";
import { platformWebsiteKeys } from "@/features/platform-website/api/platform-website.keys";
import { getOrganizationWebsite, getWebsiteSettings, getWebsiteTemplates, listGymHostnames } from "@/features/platform-website/api/websites.fetchers";

export function organizationWebsiteQuery(organizationId: string) {
  return queryOptions({
    queryKey: platformWebsiteKeys.organizationWebsite(organizationId),
    queryFn: () => getOrganizationWebsite(organizationId),
  });
}

export function websiteTemplatesQuery() {
  return queryOptions({
    queryKey: platformWebsiteKeys.websiteTemplates,
    queryFn: getWebsiteTemplates,
  });
}

export function websiteSettingsQuery() {
  return queryOptions({
    queryKey: platformWebsiteKeys.websiteSettings,
    queryFn: getWebsiteSettings,
  });
}

export function gymHostnamesQuery(cursor: string) {
  return queryOptions({
    queryKey: platformWebsiteKeys.websiteHostnamePage(cursor),
    queryFn: () => listGymHostnames(cursor),
  });
}
