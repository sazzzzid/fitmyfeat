import { LOCKED_SUPER_ADMIN_PERMISSIONS, PERMISSION_LIST } from "@/constants/permissions";
import type { PlatformRole, UpdatePlatformRoleRequest } from "@/features/access-control/types/platform-role";

export const PRIVILEGED_PERMISSIONS = ["manage_roles", "manage_platform_finance"] as const;
export const PRIVILEGED_GROUP = "privileged_access";
const INVALID = "Role values are not valid";

export function isPlatformRoleName(name: string): boolean {
  return name.length >= 1 && name.length <= 64 && !name.startsWith(" ") && !name.endsWith(" ") && /[^ ]/.test(name);
}

export function parseRank(value: string): number | null {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const rank = Number(value);
  return rank <= 100 ? rank : null;
}

export function roleDepth(role: Pick<PlatformRole, "name" | "parentRole">, roles: readonly PlatformRole[]): number {
  let depth = 0;
  let parent = role.parentRole;
  const seen = new Set<string>([role.name]);
  const byName = new Map(roles.map((item) => [item.name, item]));
  while (parent && !seen.has(parent)) {
    seen.add(parent);
    depth += 1;
    parent = byName.get(parent)?.parentRole ?? null;
  }
  return depth;
}

export function isPrivilegedPermission(permission: string): boolean {
  return PRIVILEGED_PERMISSIONS.some((item) => item === permission);
}

export function permissionLocked(roleName: string, permission: string): boolean {
  if (roleName !== "Super_Admin") {
    return false;
  }
  return LOCKED_SUPER_ADMIN_PERMISSIONS.some((item) => item === permission);
}

export function groupsForRole<T extends { code: string }>(groups: readonly T[], privileged: boolean): T[] {
  return groups.filter((group) => privileged || group.code !== PRIVILEGED_GROUP);
}

export function knownPermissions(names: readonly string[]): string[] {
  const allowed = new Set<string>(PERMISSION_LIST);
  return names.filter((name) => allowed.has(name));
}

export function rolePatch(
  values: {
    description: string;
    rank: string;
    parentRole: string;
    platformAccess: boolean;
    supportAccess: boolean;
    privileged: boolean;
  },
  role: PlatformRole,
): UpdatePlatformRoleRequest | { error: string } {
  const patch: UpdatePlatformRoleRequest = {};
  const description = values.description.length === 0 ? null : values.description;
  if (description !== role.description) {
    if (description !== null && (description.length > 200 || !/[^ ]/.test(description))) {
      return { error: INVALID };
    }
    patch.description = description;
  }
  if (role.builtIn) {
    return Object.keys(patch).length > 0 ? patch : { error: "No changes to save." };
  }
  if (values.supportAccess && values.privileged) {
    return { error: INVALID };
  }
  const rank = parseRank(values.rank);
  if (rank === null) {
    return { error: INVALID };
  }
  if (rank !== role.rank) {
    patch.rank = rank;
  }
  const parent = values.parentRole === "none" ? null : values.parentRole;
  if (parent !== role.parentRole) {
    patch.parentRole = parent;
  }
  if (values.platformAccess !== role.platformAccess) {
    patch.platformAccess = values.platformAccess;
  }
  if (values.supportAccess !== role.supportAccess) {
    patch.supportAccess = values.supportAccess;
  }
  if (values.privileged !== role.privileged) {
    patch.privileged = values.privileged;
  }
  return Object.keys(patch).length > 0 ? patch : { error: "No changes to save." };
}

function omitSecrets(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(omitSecrets);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => !/password|token|hash/i.test(key))
        .map(([key, item]) => [key, omitSecrets(item)]),
    );
  }
  return value;
}

export function auditDetailText(detail: Record<string, unknown> | null): string {
  const safe = omitSecrets(detail);
  if (!safe || typeof safe !== "object" || Array.isArray(safe)) {
    return "";
  }
  return Object.entries(safe)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
    .join(" · ");
}
