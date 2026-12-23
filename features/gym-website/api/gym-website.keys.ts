import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const gymWebsiteKeys = {
  gymWebsite: queryKeyRoots.gymWebsite,
  gymWebsiteTemplates: [...queryKeyRoots.gymWebsite, "templates"] as const,
  publicWebsite: (subdomain: string) => [...queryKeyRoots.websitePage, subdomain] as const,
};
