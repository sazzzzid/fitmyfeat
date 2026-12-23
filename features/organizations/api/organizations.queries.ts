import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { getGymFeaturePermissionAudit, getGymFeaturePermissions } from "@/features/organizations/api/gym-permissions.fetchers";
import { getOrganization, getOrganizationBranches, getOrganizationHistory, listOrganizations } from "@/features/organizations/api/organizations.fetchers";
import { organizationKeys } from "@/features/organizations/api/organizations.keys";
import { ALL_ORGANIZATIONS } from "@/features/organizations/lib/organization-actions";

export function organizationsQuery(search: string, status: string, verified: string, cursor: string) {
  return queryOptions({
    queryKey: organizationKeys.organizationList(search, status, verified, cursor),
    queryFn: () =>
      listOrganizations(
        {
          q: search,
          status: status === ALL_ORGANIZATIONS ? undefined : status,
          verified: verified === ALL_ORGANIZATIONS ? undefined : verified,
        },
        cursor || undefined,
      ),
  });
}

export function gymFeaturePermissionsQuery(gymId: string) {
  return queryOptions({
    queryKey: organizationKeys.gymPermissions(gymId),
    queryFn: () => getGymFeaturePermissions(gymId),
  });
}

export function gymFeaturePermissionAuditQuery(gymId: string, cursor: string) {
  return queryOptions({
    queryKey: organizationKeys.gymPermissionAudit(gymId, cursor),
    queryFn: () => getGymFeaturePermissionAudit(gymId, cursor),
  });
}

export function organizationQuery(id: string) {
  return queryOptions({
    queryKey: organizationKeys.organization(id),
    queryFn: () => getOrganization(id),
  });
}

export function organizationHistoryQuery(id: string) {
  return infiniteQueryOptions({
    queryKey: organizationKeys.organizationHistory(id),
    queryFn: ({ pageParam }) => getOrganizationHistory(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function organizationBranchesQuery(id: string) {
  return queryOptions({
    queryKey: organizationKeys.organizationBranches(id),
    queryFn: () => getOrganizationBranches(id),
  });
}

export function organizationChoicesQuery() {
  return queryOptions({
    queryKey: organizationKeys.organizationList("", "", ""),
    queryFn: () => listOrganizations({}),
  });
}
