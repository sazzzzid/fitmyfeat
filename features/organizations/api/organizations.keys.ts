import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const organizationKeys = {
  /** Prefix of every organization query. */
  organizations: queryKeyRoots.organizations,
  organizationList: (q: string, status: string, verified: string, cursor = "") =>
    [...queryKeyRoots.organizations, "list", q, status, verified, cursor] as const,
  organization: (id: string) => [...queryKeyRoots.organizations, id] as const,
  organizationHistory: (id: string) => [...queryKeyRoots.organizations, id, "history"] as const,
  organizationBranches: (id: string) => [...queryKeyRoots.organizations, id, "branches"] as const,
  /** Gym feature switches for one organization. Invalidating this also refreshes its audit pages. */
  gymPermissions: (id: string) => [...queryKeyRoots.organizations, id, "permissions"] as const,
  gymPermissionAudit: (id: string, cursor = "") => [...queryKeyRoots.organizations, id, "permissions", "audit", cursor] as const,
};
