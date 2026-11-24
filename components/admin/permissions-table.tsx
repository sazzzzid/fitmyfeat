"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LOCKED_SUPER_ADMIN_PERMISSIONS, PERMISSION_LIST, ROLES, type Permission } from "@/constants/permissions";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useCurrentUser } from "@/hooks/use-auth";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { shouldRefreshSession } from "@/lib/auth/session";
import { updateRolePermission } from "@/lib/api/roles";
import type { Role } from "@/types/role";

function isLocked(roleName: string, permission: Permission): boolean {
  return roleName === ROLES.SUPER_ADMIN && LOCKED_SUPER_ADMIN_PERMISSIONS.some((item) => item === permission);
}

export function PermissionsTable({ role }: { role: Role }) {
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const update = useMutation({
    mutationFn: updateRolePermission,
    onSuccess: async (_saved, body) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.roles });
      if (currentUser.data && shouldRefreshSession(currentUser.data, { roleName: body.roleName })) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      }
      toast.add({ title: "Permissions updated", type: "success" });
    },
  });

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">Permissions for {role.name}</h2>
      {update.isError ? (
        <p className="text-sm text-destructive" role="alert">{getErrorMessage(update.error)}</p>
      ) : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Permission</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PERMISSION_LIST.map((permission) => {
            const locked = isLocked(role.name, permission);
            const enabled = role.permissions[permission] === "enabled";
            return (
              <TableRow key={permission}>
                <TableCell>{permission}</TableCell>
                <TableCell>{enabled ? "On" : "Off"}</TableCell>
                <TableCell className="text-right">
                  {locked ? (
                    <span className="text-sm text-muted-foreground">Locked</span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={update.isPending}
                      onClick={() =>
                        update.mutate({
                          roleName: role.name,
                          permission,
                          state: enabled ? "disabled" : "enabled",
                        })
                      }
                    >
                      {enabled ? "Disable" : "Enable"}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </section>
  );
}
