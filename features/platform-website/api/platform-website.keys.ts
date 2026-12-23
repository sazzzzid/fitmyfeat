import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const platformWebsiteKeys = {
  websiteSettings: [...queryKeyRoots.website, "settings"] as const,
  websiteTemplates: [...queryKeyRoots.website, "templates"] as const,
  websiteHostnames: [...queryKeyRoots.website, "hostnames"] as const,
  websiteHostnamePage: (cursor = "") => [...queryKeyRoots.website, "hostnames", cursor] as const,
  organizationWebsite: (id: string) => [...queryKeyRoots.organizations, id, "website"] as const,
};
