import { queryOptions } from "@tanstack/react-query";
import { getMyWebsite, getMyWebsiteTemplates, getPublicWebsite } from "@/features/gym-website/api/gym-website.fetchers";
import { gymWebsiteKeys } from "@/features/gym-website/api/gym-website.keys";

export function myWebsiteQuery() {
  return queryOptions({
    queryKey: gymWebsiteKeys.gymWebsite,
    queryFn: getMyWebsite,
  });
}

export function myWebsiteTemplatesQuery() {
  return queryOptions({
    queryKey: gymWebsiteKeys.gymWebsiteTemplates,
    queryFn: getMyWebsiteTemplates,
  });
}

export function publicWebsiteQuery(subdomain: string) {
  return queryOptions({
    queryKey: gymWebsiteKeys.publicWebsite(subdomain),
    queryFn: () => getPublicWebsite(subdomain),
  });
}
