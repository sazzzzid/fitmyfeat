"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { canEditOwnerProfile } from "@/components/admin/owner-admin";
import { organizationStatusLabel } from "@/components/admin/organization-actions";
import {
  OrganizationAssignForm,
  UserAccessControls,
  UserActivity,
  UserEditDialog,
  UserSessions,
} from "@/components/admin/user-profile-panels";
import { EmptyBlock, ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { organizationPath } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getUserProfile, unverifyUser, verifyUser } from "@/lib/api/users";
import { formatDateTime } from "@/lib/format";

function shown(value: string | null): string {
  return value && value.length > 0 ? value : "—";
}

export function UserProfileView({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const current = useCurrentUser();
  const { can } = usePermissions();
  const allowed = current.data !== undefined && can(PERMISSIONS.MANAGE_USERS);
  const [editing, setEditing] = useState(false);
  const profile = useQuery({
    queryKey: queryKeys.userProfile(id),
    queryFn: () => getUserProfile(id),
    enabled: allowed && id.length > 0,
  });
  const verification = useMutation({
    mutationFn: (verify: boolean) => (verify ? verifyUser(id) : unverifyUser(id)),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.userProfile(id), saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.users });
      toast.add({ title: saved.verifiedAt ? "User verified" : "Verification removed", type: "success" });
    },
  });

  if (current.isPending) {
    return <LoadingBlock />;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }
  if (profile.isPending) {
    return <LoadingBlock />;
  }
  if (profile.isError) {
    if (isStatus(profile.error, 403)) {
      return <ForbiddenBlock />;
    }
    if (isStatus(profile.error, 404)) {
      return <EmptyBlock title="User was not found" />;
    }
    return <ErrorBlock message={getErrorMessage(profile.error)} onRetry={() => void profile.refetch()} />;
  }

  const account = profile.data;
  const editable = canEditOwnerProfile(account.role);
  const organizationName = account.organization
    ? account.organization.gymName && account.organization.gymName.length > 0
      ? account.organization.gymName
      : "Unnamed gym"
    : null;

  return (
    <>
      <section className="mb-6 flex flex-col gap-4 rounded-xl border border-border bg-card px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">{account.displayName && account.displayName.length > 0 ? account.displayName : account.email}</h1>
          <p className="truncate text-sm text-muted-foreground">{account.email} · {account.role.replaceAll("_", " ")}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusText tone={account.disabledAt ? "warning" : "success"} label={account.disabledAt ? "Disabled" : "Active"} className="text-xs" />
            <StatusText tone={account.lockedAt ? "warning" : "muted"} label={account.lockedAt ? "Locked" : "Not locked"} className="text-xs" />
            <StatusText tone={account.verifiedAt ? "success" : "muted"} label={account.verifiedAt ? "Verified" : "Not verified"} className="text-xs" />
          </p>
        </div>
        {editable ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
            <Button
              type="button"
              variant="outline"
              disabled={verification.isPending}
              onClick={() => verification.mutate(!account.verifiedAt)}
            >
              {account.verifiedAt ? "Remove verification" : "Verify"}
            </Button>
          </div>
        ) : null}
      </section>
      {verification.isError ? (
        <p className="mb-6 text-sm text-destructive" role="alert">{getErrorMessage(verification.error)}</p>
      ) : null}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <DashboardCard title="Account">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Display name" value={shown(account.displayName)} />
            <Detail label="Contact" value={shown(account.contact)} />
            <Detail label="Verified" value={account.verifiedAt ? formatDateTime(account.verifiedAt) : "Not verified"} />
            <Detail label="Disabled" value={account.disabledAt ? formatDateTime(account.disabledAt) : "—"} />
            <Detail label="Locked" value={account.lockedAt ? formatDateTime(account.lockedAt) : "—"} />
          </dl>
        </DashboardCard>
        <DashboardCard title="Organization">
          {account.organization && organizationName ? (
            <Link href={organizationPath(account.organization.id)} className="text-sm font-medium underline-offset-4 hover:underline">
              {organizationName} · {organizationStatusLabel(account.organization.status)}
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground">No organization.</p>
          )}
        </DashboardCard>
      </div>
      <div className="space-y-6">
        <DashboardCard title="Access">
          <UserAccessControls profile={account} currentUserId={current.data.id} />
        </DashboardCard>
        {!account.organization && editable ? (
          <DashboardCard title="Assign organization">
            <OrganizationAssignForm profile={account} />
          </DashboardCard>
        ) : null}
        <UserSessions id={account.id} />
        <UserActivity id={account.id} />
      </div>
      {editable && editing ? <UserEditDialog profile={account} open={editing} onOpenChange={setEditing} /> : null}
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}
