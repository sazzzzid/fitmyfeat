"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  groupsForRole,
  isPlatformRoleName,
  isPrivilegedPermission,
  parseRank,
  permissionLocked,
  roleDepth,
  rolePatch,
} from "@/features/access-control/components/platform-role-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PERMISSION_LIST } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { getErrorMessage } from "@/lib/api/client";
import { shouldRefreshSession } from "@/lib/session/session";
import { sessionKeys } from "@/lib/session/session.keys";
import { accessControlKeys } from "@/features/access-control/api/access-control.keys";
import {
  applyPermissionGroup,
  createPlatformRole,
  deletePlatformRole,
  setPlatformRolePermission,
  updatePlatformRole,
} from "@/features/access-control/api/platform-roles.fetchers";
import type { PlatformRole, UpdatePlatformRoleRequest } from "@/features/access-control/types/platform-role";
import { usePermissionGroups, usePlatformRoles } from "@/features/access-control/api/access-control.hooks";

export function PlatformRolesView() {
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const roles = usePlatformRoles();
  const groups = usePermissionGroups();
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<PlatformRole | null>(null);

  async function refresh(roleName?: string) {
    await queryClient.invalidateQueries({ queryKey: accessControlKeys.platformRoles });
    await queryClient.invalidateQueries({ queryKey: accessControlKeys.platformRoleAudit });
    await queryClient.invalidateQueries({ queryKey: accessControlKeys.roles });
    if (roleName && currentUser.data && shouldRefreshSession(currentUser.data, { roleName })) {
      await queryClient.invalidateQueries({ queryKey: sessionKeys.currentUser });
    }
  }

  async function run(key: string, action: () => Promise<unknown>, roleName?: string) {
    setPending(key);
    setMessage(null);
    try {
      await action();
      await refresh(roleName);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  const list = roles.data?.roles ?? [];
  const selected = list.find((role) => role.name === selectedName) ?? list[0] ?? null;

  return (
    <>
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <div className="space-y-6">
      {roles.isPending ? <LoadingBlock /> : null}
      {roles.isError ? <ErrorBlock message={getErrorMessage(roles.error)} onRetry={() => void roles.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
        <h2 className="text-base font-semibold">Roles</h2>
        {roles.data && list.length === 0 ? <EmptyBlock title="No roles." /> : null}
        {list.length > 0 ? (
          <ul className="text-sm">
            {list.map((role) => (
              <li key={role.name} className="border-t border-border py-3 first:border-t-0 first:pt-0" style={{ paddingLeft: `${roleDepth(role, list) * 1.25}rem` }}>
                <button type="button" className="w-full text-left" onClick={() => setSelectedName(role.name)}>
                  <p className={selected?.name === role.name ? "font-semibold" : "font-medium"}>{role.name}</p>
                  <p className="mt-0.5 text-muted-foreground">
                    {role.description ?? "No description"} · Parent {role.parentRole ?? "None"} · Rank {role.rank}
                  </p>
                </button>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {role.platformAccess ? <Badge>Platform</Badge> : null}
                  {role.supportAccess ? <Badge>Support</Badge> : null}
                  {role.privileged ? <Badge>Privileged</Badge> : null}
                  {role.builtIn ? null : (
                    <Button type="button" variant="outline" className="h-7" onClick={() => setDeleting(role)}>
                      Delete
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      <CreateRoleForm roles={list} pending={pending !== null} onCreate={(body) => run("create", () => createPlatformRole(body))} />
      </div>
      {selected ? (
        <RoleEditor
          key={`${selected.name}:${selected.rank}:${selected.parentRole ?? ""}:${selected.description ?? ""}:${String(selected.platformAccess)}:${String(selected.supportAccess)}:${String(selected.privileged)}`}
          role={selected}
          roles={list}
          groups={groupsForRole(groups.data?.groups ?? [], selected.privileged)}
          pending={pending !== null}
          onInvalid={setMessage}
          onSave={(body) => run(`save:${selected.name}`, () => updatePlatformRole(selected.name, body))}
          onPermission={(permission, state) =>
            run(
              `permission:${permission}`,
              async () => {
                await setPlatformRolePermission(selected.name, { permission, state });
              },
              selected.name,
            )
          }
          onApplyGroup={(code) => run(`group:${code}`, () => applyPermissionGroup(selected.name, code), selected.name)}
        />
      ) : null}
    </div>
      <DeleteRoleDialog
        key={deleting?.name ?? "closed"}
        role={deleting}
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null);
          }
        }}
        onDeleted={async () => {
          await refresh();
          setDeleting(null);
        }}
      />
    </>
  );
}

function RoleEditor({
  role,
  roles,
  groups,
  pending,
  onInvalid,
  onSave,
  onPermission,
  onApplyGroup,
}: {
  role: PlatformRole;
  roles: PlatformRole[];
  groups: { code: string; name: string }[];
  pending: boolean;
  onInvalid: (message: string) => void;
  onSave: (body: UpdatePlatformRoleRequest) => Promise<void>;
  onPermission: (permission: string, state: "enabled" | "disabled") => Promise<void>;
  onApplyGroup: (code: string) => Promise<void>;
}) {
  const [description, setDescription] = useState(role.description ?? "");
  const [rank, setRank] = useState(String(role.rank));
  const [parentRole, setParentRole] = useState(role.parentRole ?? "none");
  const [platformAccess, setPlatformAccess] = useState(role.platformAccess);
  const [supportAccess, setSupportAccess] = useState(role.supportAccess);
  const [privileged, setPrivileged] = useState(role.privileged);
  const [group, setGroup] = useState(groups[0]?.code ?? "none");
  const selectedGroup = groups.some((item) => item.code === group) ? group : (groups[0]?.code ?? "none");
  const parsed = parseRank(rank);
  const parents = roles.filter((item) => item.name !== role.name && parsed !== null && item.rank > parsed);
  const parentItems = [{ value: "none", label: "No parent" }, ...parents.map((item) => ({ value: item.name, label: item.name }))];
  const parentValue = parentItems.some((item) => item.value === parentRole) ? parentRole : "none";

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">{role.name}</h2>
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const patch = rolePatch({ description, rank, parentRole: parentValue, platformAccess, supportAccess, privileged }, role);
          if ("error" in patch) {
            onInvalid(patch.error);
            return;
          }
          void onSave(patch);
        }}
      >
        <FormField id="role-description" label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
        {role.builtIn ? null : (
          <>
            <FormField id="role-rank" label="Rank" inputMode="numeric" value={rank} onChange={(event) => setRank(event.target.value)} />
            <ChoiceSelect
              id="role-parent"
              label="Parent"
              value={parentValue}
              items={parentItems}
              onChange={setParentRole}
            />
            <Flag label="Platform" checked={platformAccess} onChange={setPlatformAccess} />
            <Flag
              label="Support"
              checked={supportAccess}
              onChange={(checked) => {
                setSupportAccess(checked);
                if (checked) {
                  setPrivileged(false);
                }
              }}
            />
            <Flag
              label="Privileged"
              checked={privileged}
              onChange={(checked) => {
                setPrivileged(checked);
                if (checked) {
                  setSupportAccess(false);
                }
              }}
            />
          </>
        )}
        <Button type="submit" className="sm:w-fit" disabled={pending}>Save role</Button>
      </form>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-64">
          <ChoiceSelect
            id="apply-group"
            label="Apply group"
            value={selectedGroup}
            items={groups.length > 0 ? groups.map((item) => ({ value: item.code, label: item.name })) : [{ value: "none", label: "No group" }]}
            onChange={setGroup}
          />
        </div>
        <Button type="button" variant="outline" disabled={pending || selectedGroup === "none"} onClick={() => void onApplyGroup(selectedGroup)}>
          Apply group
        </Button>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PERMISSION_LIST.map((permission) => {
          const enabled = role.permissions[permission] === "enabled";
          const locked = permissionLocked(role.name, permission);
          const blocked = locked || (isPrivilegedPermission(permission) && !role.privileged);
          return (
            <li key={permission}>
              <Label className="flex items-center gap-2 text-sm font-normal">
                <Checkbox
                  checked={enabled}
                  disabled={pending || blocked}
                  onCheckedChange={(checked) => {
                    void onPermission(permission, checked === true ? "enabled" : "disabled");
                  }}
                />
                {permission}
                {locked ? <span className="text-muted-foreground">Locked</span> : null}
              </Label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CreateRoleForm({
  roles,
  pending,
  onCreate,
}: {
  roles: PlatformRole[];
  pending: boolean;
  onCreate: (body: {
    name: string;
    description?: string;
    rank: number;
    parentRole?: string | null;
    platformAccess: boolean;
    supportAccess: boolean;
    privileged: boolean;
  }) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rank, setRank] = useState("30");
  const [parentRole, setParentRole] = useState("none");
  const [platformAccess, setPlatformAccess] = useState(true);
  const [supportAccess, setSupportAccess] = useState(false);
  const [privileged, setPrivileged] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const parsedRank = parseRank(rank);
  const parents = roles.filter((role) => parsedRank !== null && role.rank > parsedRank);
  const parentItems = [{ value: "none", label: "No parent" }, ...parents.map((role) => ({ value: role.name, label: role.name }))];
  const parentValue = parentItems.some((item) => item.value === parentRole) ? parentRole : "none";

  return (
    <form
      className="grid gap-3 rounded-xl border border-border bg-card px-6 py-5 sm:grid-cols-2"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (
          !isPlatformRoleName(name) ||
          parsedRank === null ||
          (description.length > 0 && (description.length > 200 || !/[^ ]/.test(description))) ||
          (supportAccess && privileged)
        ) {
          setMessage("Role values are not valid");
          return;
        }
        setMessage(null);
        void onCreate({
          name,
          ...(description.length > 0 ? { description } : {}),
          rank: parsedRank,
          parentRole: parentValue === "none" ? null : parentValue,
          platformAccess,
          supportAccess,
          privileged,
        });
      }}
    >
      <h2 className="text-base font-semibold sm:col-span-2">Create role</h2>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField id="new-role-name" label="Name" value={name} onChange={(event) => setName(event.target.value)} />
      <FormField id="new-role-description" label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
      <FormField id="new-role-rank" label="Rank" inputMode="numeric" value={rank} onChange={(event) => setRank(event.target.value)} />
      <ChoiceSelect
        id="new-role-parent"
        label="Parent"
        value={parentValue}
        items={parentItems}
        onChange={setParentRole}
      />
      <Flag label="Platform" checked={platformAccess} onChange={setPlatformAccess} />
      <Flag label="Support" checked={supportAccess} onChange={(checked) => { setSupportAccess(checked); if (checked) setPrivileged(false); }} />
      <Flag label="Privileged" checked={privileged} onChange={(checked) => { setPrivileged(checked); if (checked) setSupportAccess(false); }} />
      <Button type="submit" className="sm:w-fit" disabled={pending}>Create role</Button>
    </form>
  );
}

function Flag({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <Label className="flex h-9 items-center gap-2 text-sm font-normal">
      <Switch checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {label}
    </Label>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="rounded-md border border-border px-2 py-0.5 text-xs">{children}</span>;
}

function DeleteRoleDialog({
  role,
  open,
  onOpenChange,
  onDeleted,
}: {
  role: PlatformRole | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => Promise<void>;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this role?</AlertDialogTitle>
          <AlertDialogDescription>
            {role ? `${role.name} can be deleted only while it has no users and no child roles.` : "This role can be deleted only while it is unused."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={!role || pending}
            onClick={() => {
              if (!role) {
                return;
              }
              setPending(true);
              setMessage(null);
              void deletePlatformRole(role.name)
                .then(onDeleted)
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            {pending ? "Deleting" : "Delete role"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
