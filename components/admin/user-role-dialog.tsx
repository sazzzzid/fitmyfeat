"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { assignableRoleNames } from "@/components/admin/assignable-roles";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { shouldRefreshSession } from "@/lib/session/session";
import { getRoles } from "@/lib/api/roles";
import { updateUserRole } from "@/lib/api/users";
import type { UserAccount } from "@/types/user";

export function UserRoleDialog({
  user,
  open,
  onOpenChange,
  onSaved,
}: {
  user: UserAccount | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const [roleName, setRoleName] = useState<string | null>(user?.role ?? null);
  const roles = useQuery({
    queryKey: queryKeys.roles,
    queryFn: getRoles,
    enabled: open,
  });
  const save = useMutation({
    mutationFn: updateUserRole,
    onSuccess: async (_saved, body) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.users });
      onSaved?.();
      if (currentUser.data && shouldRefreshSession(currentUser.data, { email: body.email })) {
        await queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      }
      toast.add({ title: "Role updated", type: "success" });
      onOpenChange(false);
    },
  });

  const selected = roleName ?? user?.role ?? null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next && user) {
          setRoleName(user.role);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            {user ? `Choose a role for ${user.email}.` : "Choose a role."}
          </DialogDescription>
        </DialogHeader>
        {roles.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(roles.error)}</p>
        ) : (
          <Select value={selected} onValueChange={setRoleName}>
            <SelectTrigger className="w-full" aria-label="Role">
              <SelectValue placeholder="Select a role" />
            </SelectTrigger>
            <SelectContent>
              {assignableRoleNames((roles.data?.roles ?? []).map((role) => role.name)).map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {save.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(save.error)}</p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!user || !selected || selected === user.role || save.isPending}
            onClick={() => {
              if (!user || !selected) {
                return;
              }
              save.mutate({ email: user.email, roleName: selected });
            }}
          >
            {save.isPending ? "Saving" : "Save role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
