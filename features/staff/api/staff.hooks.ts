"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeyRoots } from "@/lib/api/query-key-roots";
import { disableStaff, enableStaff, updateRoleTemplate } from "@/features/staff/api/staff.fetchers";
import { staffKeys } from "@/features/staff/api/staff.keys";
import { roleTemplatesQuery, staffProfileQuery, staffQuery, trainersQuery } from "@/features/staff/api/staff.queries";
import type { StaffMember, UpdateTemplateRequest } from "@/features/staff/types/staff";

export function useStaff(enabled = true) {
  return useQuery({ ...staffQuery(), enabled });
}

export function useRoleTemplates(enabled = true) {
  return useQuery({ ...roleTemplatesQuery(), enabled });
}

export function useStaffProfile(staffId: string | undefined, enabled: boolean) {
  return useQuery({ ...staffProfileQuery(staffId), enabled });
}

export function useTrainers(enabled: boolean) {
  return useQuery({ ...trainersQuery(), enabled });
}

// Mutation hooks. Each one awaits its invalidations, then calls `onSuccess`, as the screens did.

export function useUpdateRoleTemplate(templateName: string, options: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateTemplateRequest) => updateRoleTemplate(templateName, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: staffKeys.roleTemplates });
      await queryClient.invalidateQueries({ queryKey: queryKeyRoots.auditLog });
      options.onSuccess?.();
    },
  });
}

/** Enables a disabled staff member, or disables an enabled one. */
export function useToggleStaff(options: { onSuccess?: (member: StaffMember) => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (member: StaffMember) => (member.disabled ? enableStaff(member.id) : disableStaff(member.id)),
    onSuccess: async (_saved, member) => {
      await queryClient.invalidateQueries({ queryKey: staffKeys.staff });
      await queryClient.invalidateQueries({ queryKey: queryKeyRoots.auditLog });
      options.onSuccess?.(member);
    },
  });
}
