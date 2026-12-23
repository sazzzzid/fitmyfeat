"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Permission } from "@/constants/permissions";
import { updateGymFeaturePermission } from "@/features/organizations/api/gym-permissions.fetchers";
import { unverifyOrganization, verifyOrganization } from "@/features/organizations/api/organizations.fetchers";
import { organizationKeys } from "@/features/organizations/api/organizations.keys";
import type { GymFeaturePermissions } from "@/features/organizations/types/gym-permission";
import type { OrganizationProfile } from "@/features/organizations/types/organization";
import { gymFeaturePermissionAuditQuery, gymFeaturePermissionsQuery, organizationBranchesQuery, organizationChoicesQuery, organizationHistoryQuery, organizationQuery, organizationsQuery } from "@/features/organizations/api/organizations.queries";

export function useOrganizations(search: string, status: string, verified: string, cursor: string, enabled: boolean) {
  return useQuery({ ...organizationsQuery(search, status, verified, cursor), enabled });
}

export function useGymFeaturePermissions(gymId: string) {
  return useQuery(gymFeaturePermissionsQuery(gymId));
}

export function useGymFeaturePermissionAudit(gymId: string, cursor: string) {
  return useQuery(gymFeaturePermissionAuditQuery(gymId, cursor));
}

export function useOrganization(id: string, enabled: boolean) {
  return useQuery({ ...organizationQuery(id), enabled });
}

export function useOrganizationHistory(id: string, enabled: boolean) {
  return useInfiniteQuery({ ...organizationHistoryQuery(id), enabled });
}

export function useOrganizationBranches(id: string, enabled: boolean) {
  return useQuery({ ...organizationBranchesQuery(id), enabled });
}

export function useOrganizationChoices() {
  return useQuery(organizationChoicesQuery());
}

// Mutation hooks. Each keeps the order the screen used: cache writes and refreshes, then the screen's callback.

/** Verifies or unverifies one organization. Writes the profile, refreshes the lists without waiting, then calls `onSuccess`. */
export function useOrganizationVerification(id: string, options: { onSuccess?: (saved: OrganizationProfile) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (verify: boolean) => (verify ? verifyOrganization(id) : unverifyOrganization(id)),
    onSuccess: (saved) => {
      queryClient.setQueryData(organizationKeys.organization(id), saved);
      void queryClient.invalidateQueries({ queryKey: organizationKeys.organizations });
      options.onSuccess?.(saved);
    },
  });
}

/**
 * Switches one gym feature, with an optimistic update. `onMutate` runs before the cache is touched;
 * `onError` runs after the rollback.
 */
export function useUpdateGymFeaturePermission(
  gymId: string,
  options: { onMutate?: () => void; onError?: (error: Error) => void } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { permission: Permission; enabled: boolean }) => updateGymFeaturePermission(gymId, input),
    onMutate: async (input) => {
      options.onMutate?.();
      await queryClient.cancelQueries({ queryKey: organizationKeys.gymPermissions(gymId), exact: true });
      const previous = queryClient.getQueryData<GymFeaturePermissions>(organizationKeys.gymPermissions(gymId));
      if (previous) {
        queryClient.setQueryData<GymFeaturePermissions>(organizationKeys.gymPermissions(gymId), {
          ...previous,
          permissions: previous.permissions.map((row) =>
            row.permission === input.permission ? { ...row, enabled: input.enabled } : row,
          ),
        });
      }
      return { previous };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: organizationKeys.gymPermissions(gymId) });
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(organizationKeys.gymPermissions(gymId), context.previous);
      }
      options.onError?.(error);
    },
  });
}
