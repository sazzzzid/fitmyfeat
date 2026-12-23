"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { OrganizationEntitlement } from "@/components/admin/organization-entitlement";
import { OrganizationWebsite } from "@/components/admin/organization-website";
import {
  AssignOwnerDialog,
  LifecycleControls,
  OrganizationEditDialog,
} from "@/components/admin/organization-dialogs";
import {
  branchLimitText,
  historyActionLabel,
  historyDetailText,
  lifecycleActions,
  organizationIsArchived,
  organizationStatusLabel,
} from "@/components/admin/organization-actions";
import { EmptyBlock, ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { LogoTile } from "@/components/layout/gym-logo-tile";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import {
  getOrganization,
  getOrganizationBranches,
  getOrganizationHistory,
  unverifyOrganization,
  verifyOrganization,
} from "@/lib/api/organizations";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function shown(value: string | null): string {
  return value && value.length > 0 ? value : "—";
}

const STATUS_TONE: Record<string, StatusTone> = {
  active: "success",
  pending: "warning",
  setup_in_progress: "info",
  suspended: "warning",
  inactive: "muted",
  archived: "muted",
};

export function OrganizationProfile({ id, gymFeatures }: { id: string; gymFeatures?: React.ReactNode }) {
  const queryClient = useQueryClient();
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);
  const [editing, setEditing] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const organization = useQuery({
    queryKey: queryKeys.organization(id),
    queryFn: () => getOrganization(id),
    enabled: allowed,
  });
  const history = useInfiniteQuery({
    queryKey: queryKeys.organizationHistory(id),
    queryFn: ({ pageParam }) => getOrganizationHistory(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: allowed && organization.isSuccess,
  });
  const branches = useQuery({
    queryKey: queryKeys.organizationBranches(id),
    queryFn: () => getOrganizationBranches(id),
    enabled: allowed && organization.isSuccess,
  });
  const verification = useMutation({
    mutationFn: (verify: boolean) => (verify ? verifyOrganization(id) : unverifyOrganization(id)),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.organization(id), saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
      toast.add({ title: saved.verifiedAt ? "Organization verified" : "Verification removed", type: "success" });
    },
  });

  if (user.isPending) {
    return <LoadingBlock />;
  }
  if (!allowed) {
    return <ForbiddenBlock />;
  }
  if (organization.isPending) {
    return <LoadingBlock />;
  }
  if (organization.isError) {
    if (isStatus(organization.error, 403)) {
      return <ForbiddenBlock />;
    }
    if (isStatus(organization.error, 404)) {
      return <EmptyBlock title="Organization was not found" />;
    }
    return <ErrorBlock message={getErrorMessage(organization.error)} onRetry={() => void organization.refetch()} />;
  }

  const profile = organization.data;
  const archived = organizationIsArchived(profile.status);
  const entries = history.data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <>
      <section className="mb-6 flex flex-col gap-4 rounded-xl border border-border bg-card px-6 py-5 sm:flex-row sm:items-center">
        <LogoTile name={profile.gymName} logoValue={profile.logoValue} />
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">
            {profile.gymName && profile.gymName.length > 0 ? profile.gymName : "Unnamed gym"}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <StatusText tone={STATUS_TONE[profile.status] ?? "muted"} label={organizationStatusLabel(profile.status)} />
            <StatusText tone={profile.verifiedAt ? "success" : "muted"} label={profile.verifiedAt ? "Verified" : "Not verified"} />
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {profile.logoValue ? "Logo uploaded by the owner." : "No logo yet."}
          </p>
        </div>
        {archived ? null : (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
            <Button type="button" variant="outline" onClick={() => setAssigning(true)}>Assign owner</Button>
            <Button
              type="button"
              variant="outline"
              disabled={verification.isPending}
              onClick={() => verification.mutate(!profile.verifiedAt)}
            >
              {profile.verifiedAt ? "Remove verification" : "Verify"}
            </Button>
          </div>
        )}
      </section>
      {profile.status === "setup_in_progress" ? (
        <p className="mb-6 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          The owner still uploads the logo and completes setup before the gym can be activated.
        </p>
      ) : null}
      {verification.isError ? (
        <p className="mb-6 text-sm text-destructive" role="alert">{getErrorMessage(verification.error)}</p>
      ) : null}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <DashboardCard title="Contact">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Owner name" value={shown(profile.ownerDisplayName)} />
            <Detail label="Owner email" value={profile.ownerEmail} />
            <Detail label="Contact" value={shown(profile.contact)} />
            <Detail label="Contact email" value={shown(profile.contactEmail)} />
            <Detail label="Address" value={shown(profile.address)} />
            <Detail label="Opening hours" value={shown(profile.timing)} />
            <Detail label="Map link" value={shown(profile.mapsUrl)} />
            <Detail label="Description" value={shown(profile.description)} />
          </dl>
        </DashboardCard>
        <DashboardCard title="Record">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Gym code" value={profile.gymCode} className="tabular-nums" />
            <Detail label="Submitted" value={profile.submittedAt ? formatDateTime(profile.submittedAt) : "—"} />
            <Detail label="Activated" value={profile.activatedAt ? formatDateTime(profile.activatedAt) : "—"} />
            <Detail label="Verified" value={profile.verifiedAt ? formatDateTime(profile.verifiedAt) : "Not verified"} />
            <Detail label="Archived" value={profile.archivedAt ? formatDateTime(profile.archivedAt) : "—"} />
          </dl>
        </DashboardCard>
      </div>
      <OrganizationEntitlement organizationId={profile.id} archived={archived} />
      {gymFeatures}
      <OrganizationWebsite organizationId={profile.id} archived={archived} />
      <div className="space-y-6">
      {lifecycleActions(profile.status).length > 0 ? (
        <DashboardCard title="Lifecycle">
          <LifecycleControls organization={profile} />
        </DashboardCard>
      ) : null}
      <DashboardCard
        title="Branches"
        action={branches.data ? <span className="text-xs text-muted-foreground">{branchLimitText(branches.data.maxBranches)}</span> : null}
      >
        {branches.isError ? (
          <ErrorBlock message={getErrorMessage(branches.error)} onRetry={() => void branches.refetch()} />
        ) : null}
        {branches.data && branches.data.branches.length === 0 ? <EmptyBlock title="No branches." /> : null}
        {branches.data && branches.data.branches.length > 0 ? (
          <ul>
            {branches.data.branches.map((branch) => (
              <li key={branch.id} className="flex items-center justify-between gap-3 border-t border-border py-3 text-sm first:border-t-0 first:pt-0">
                <div className="min-w-0">
                  <p className="font-medium">{branch.name}</p>
                  <p className="truncate text-muted-foreground">{branch.address}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{branch.isPrimary ? "Primary" : branch.phone ?? ""}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </DashboardCard>
      <DashboardCard title="History">
        {history.isError ? <ErrorBlock message={getErrorMessage(history.error)} onRetry={() => void history.refetch()} /> : null}
        {history.data && entries.length === 0 ? <EmptyBlock title="No organization history." /> : null}
        {entries.length > 0 ? (
          <ol>
            {entries.map((entry) => {
              const detail = historyDetailText(entry.detail);
              return (
                <li key={entry.id} className="flex items-baseline justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{historyActionLabel(entry.action)}</p>
                    <p className="truncate text-xs text-muted-foreground">{entry.actorEmail}{detail ? ` · ${detail}` : ""}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                </li>
              );
            })}
          </ol>
        ) : null}
        {history.hasNextPage ? (
          <Button type="button" variant="outline" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>
            {history.isFetchingNextPage ? "Loading" : "Load more"}
          </Button>
        ) : null}
      </DashboardCard>
      </div>
      {archived ? null : (
        <>
          <OrganizationEditDialog organization={profile} open={editing} onOpenChange={setEditing} />
          <AssignOwnerDialog organization={profile} open={assigning} onOpenChange={setAssigning} />
        </>
      )}
    </>
  );
}

function Detail({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-sm", className)}>{value}</dd>
    </div>
  );
}
