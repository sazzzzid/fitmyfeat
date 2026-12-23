"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { knownPermissions } from "@/features/access-control/components/platform-role-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PERMISSION_LIST } from "@/constants/permissions";
import { getErrorMessage } from "@/lib/api/client";
import { updatePermissionGroup } from "@/features/access-control/api/platform-roles.fetchers";
import { accessControlKeys } from "@/features/access-control/api/access-control.keys";
import { usePermissionGroups } from "@/features/access-control/api/access-control.hooks";

export function PermissionGroups() {
  const queryClient = useQueryClient();
  const groups = usePermissionGroups();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const list = groups.data?.groups ?? [];
  const selected = list.find((group) => group.code === selectedCode) ?? list[0] ?? null;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Permission groups</h2>
      <p className="max-w-2xl text-sm text-muted-foreground">
        A group is a list of permissions. Saving it does not change a role until the group is applied.
      </p>
      {groups.isPending ? <LoadingBlock /> : null}
      {groups.isError ? <ErrorBlock message={getErrorMessage(groups.error)} onRetry={() => void groups.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {selected ? (
        <GroupEditor
          key={`${selected.code}:${selected.permissions.join(",")}`}
          code={selected.code}
          name={selected.name}
          permissions={knownPermissions(selected.permissions)}
          groups={list.map((group) => ({ value: group.code, label: group.name }))}
          onSelect={setSelectedCode}
          onSave={async (permissions) => {
            setMessage(null);
            try {
              await updatePermissionGroup(selected.code, permissions);
              await queryClient.invalidateQueries({ queryKey: accessControlKeys.permissionGroups });
              await queryClient.invalidateQueries({ queryKey: accessControlKeys.platformRoleAudit });
            } catch (error) {
              setMessage(getErrorMessage(error));
            }
          }}
        />
      ) : null}
    </section>
  );
}

function GroupEditor({
  code,
  name,
  permissions,
  groups,
  onSelect,
  onSave,
}: {
  code: string;
  name: string;
  permissions: string[];
  groups: { value: string; label: string }[];
  onSelect: (code: string) => void;
  onSave: (permissions: string[]) => Promise<void>;
}) {
  const [selected, setSelected] = useState<string[]>(permissions);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setPending(true);
        void onSave(knownPermissions(selected)).finally(() => setPending(false));
      }}
    >
      <div className="max-w-sm">
        <ChoiceSelect id="permission-group" label="Group" value={code} items={groups} onChange={onSelect} />
      </div>
      <p className="text-sm text-muted-foreground">{name}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PERMISSION_LIST.map((permission) => (
          <li key={permission}>
            <Label className="flex items-center gap-2 text-sm font-normal">
              <Checkbox
                checked={selected.includes(permission)}
                disabled={pending}
                onCheckedChange={(checked) => {
                  setSelected((current) =>
                    checked === true ? [...current, permission] : current.filter((item) => item !== permission),
                  );
                }}
              />
              {permission}
            </Label>
          </li>
        ))}
      </ul>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving" : "Save group"}
      </Button>
    </form>
  );
}
