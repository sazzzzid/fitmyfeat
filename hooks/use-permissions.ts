"use client";

import { canAny } from "@/lib/auth/session";
import type { Permission } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";

export function usePermissions() {
  const query = useCurrentUser();
  const permissions = query.data?.permissions ?? [];

  return {
    can(permission: Permission) {
      return permissions.includes(permission);
    },
    canAny(required: readonly Permission[]) {
      return canAny(permissions, required);
    },
  };
}
