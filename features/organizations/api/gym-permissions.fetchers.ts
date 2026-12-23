import { apiClient } from "@/lib/api/client";
import { pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type {
  GymFeaturePermissionAudit,
  GymFeaturePermissionAuditEntry,
  GymFeaturePermissions,
  UpdateGymFeaturePermissionRequest,
  UpdateGymFeaturePermissionResponse,
} from "@/features/organizations/types/gym-permission";

function permissionsPath(gymId: string): string {
  return `/admin/gyms/${encodeURIComponent(gymId)}/permissions`;
}

export async function getGymFeaturePermissions(gymId: string): Promise<GymFeaturePermissions> {
  const response = await apiClient.get<GymFeaturePermissions>(permissionsPath(gymId));
  return response.data;
}

export async function updateGymFeaturePermission(
  gymId: string,
  body: UpdateGymFeaturePermissionRequest,
): Promise<UpdateGymFeaturePermissionResponse> {
  const response = await apiClient.patch<UpdateGymFeaturePermissionResponse>(permissionsPath(gymId), {
    permission: body.permission,
    enabled: body.enabled,
  });
  return response.data;
}

/** One page of gym-feature changes. No date filter. `cursor` is omitted on the first page. */
export async function getGymFeaturePermissionAudit(
  gymId: string,
  cursor?: string,
): Promise<GymFeaturePermissionAudit> {
  const response = await apiClient.get<unknown>(`${permissionsPath(gymId)}/audit`, {
    params: pageParams({}, pageCursor(cursor)),
  });
  const page = parsePage<GymFeaturePermissionAuditEntry>(response.data, "entries");
  return { entries: page.items, nextCursor: page.nextCursor };
}
