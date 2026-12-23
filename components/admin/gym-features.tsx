"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Suspense, useState } from "react";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS, ROLES, type Permission } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { getGymFeaturePermissionAudit, getGymFeaturePermissions, updateGymFeaturePermission } from "@/lib/api/gym-permissions";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { GymFeaturePermissions } from "@/types/gym-permission";

const FEATURE_LABEL: Partial<Record<Permission, string>> = {
  [PERMISSIONS.MANAGE_MEMBERS]: "Members",
  [PERMISSIONS.ATTENDANCE]: "Attendance",
  [PERMISSIONS.MEMBERSHIP_MANAGEMENT]: "Membership Management",
  [PERMISSIONS.LEADS]: "Leads & CRM",
  [PERMISSIONS.MANAGE_STAFF]: "Staff & Trainers",
  [PERMISSIONS.MEMBER_SUPPORT]: "Feedback & Support",
  [PERMISSIONS.MANAGE_GYM_FINANCE]: "Finance",
  [PERMISSIONS.MEMBERSHIP_PLANS]: "Membership Plans",
  [PERMISSIONS.MANAGE_GYM_MARKETPLACE]: "Marketplace",
  [PERMISSIONS.MANAGE_COMMUNICATIONS]: "Communications",
  [PERMISSIONS.MARKETING]: "Marketing",
  [PERMISSIONS.GYM_WEBSITE]: "Website Management",
  [PERMISSIONS.REPORTS]: "Reports & Analytics",
  [PERMISSIONS.GYM_SETTINGS]: "Gym Settings",
  [PERMISSIONS.AUDIT_LOG]: "Audit Log",
};

function featureLabel(permission: string): string {
  return FEATURE_LABEL[permission as Permission] ?? permission;
}

function enabledText(value: boolean): string {
  return value ? "Enabled" : "Disabled";
}

/** 403, 404, 400, and 409 carry the message the screen should show. */
function gymPermissionMessage(error: unknown): string | null {
  if (!(error instanceof ApiError)) {
    return null;
  }
  if (error.statusCode !== 400 && error.statusCode !== 403 && error.statusCode !== 404 && error.statusCode !== 409) {
    return null;
  }
  return error.message;
}

export function GymFeatures({ gymId }: { gymId: string }) {
  const user = useCurrentUser();
  if (user.data?.role !== ROLES.SUPER_ADMIN || gymId.length === 0) {
    return null;
  }
  return (
    <Suspense fallback={<LoadingBlock />}>
      <GymFeaturePanel gymId={gymId} />
    </Suspense>
  );
}

function GymFeaturePanel({ gymId }: { gymId: string }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);
  const list = useQuery({
    queryKey: queryKeys.gymPermissions(gymId),
    queryFn: () => getGymFeaturePermissions(gymId),
  });
  const update = useMutation({
    mutationFn: (input: { permission: Permission; enabled: boolean }) => updateGymFeaturePermission(gymId, input),
    onMutate: async (input) => {
      setMessage(null);
      await queryClient.cancelQueries({ queryKey: queryKeys.gymPermissions(gymId), exact: true });
      const previous = queryClient.getQueryData<GymFeaturePermissions>(queryKeys.gymPermissions(gymId));
      if (previous) {
        queryClient.setQueryData<GymFeaturePermissions>(queryKeys.gymPermissions(gymId), {
          ...previous,
          permissions: previous.permissions.map((row) =>
            row.permission === input.permission ? { ...row, enabled: input.enabled } : row,
          ),
        });
      }
      return { previous };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.gymPermissions(gymId) });
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.gymPermissions(gymId), context.previous);
      }
      setMessage(gymPermissionMessage(error) ?? getErrorMessage(error));
    },
  });
  const listMessage = list.isError ? gymPermissionMessage(list.error) : null;
  const listBlocked =
    list.isError &&
    list.error instanceof ApiError &&
    (list.error.statusCode === 403 || list.error.statusCode === 404);

  return (
    <section className="mb-6 space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Gym features</h2>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {list.isLoading ? <LoadingBlock /> : null}
      {listMessage ? <p className="text-sm text-destructive" role="alert">{listMessage}</p> : null}
      {list.isError && !listMessage ? (
        <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : null}
      {list.data ? (
        <ul>
          {list.data.permissions.map((row) => (
            <li key={row.permission} className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0">
              <Label htmlFor={`gym-feature-${row.permission}`} className="font-normal">
                {featureLabel(row.permission)}
              </Label>
              <Switch
                id={`gym-feature-${row.permission}`}
                checked={row.enabled}
                disabled={update.isPending}
                onCheckedChange={(checked) => {
                  update.mutate({ permission: row.permission, enabled: checked === true });
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {list.isSuccess || (list.isError && !listBlocked) ? <GymFeatureAudit gymId={gymId} /> : null}
    </section>
  );
}

function GymFeatureAudit({ gymId }: { gymId: string }) {
  const { cursor, setCursor } = useListCursor();
  const audit = useQuery({
    queryKey: queryKeys.gymPermissionAudit(gymId, cursor),
    queryFn: () => getGymFeaturePermissionAudit(gymId, cursor),
  });
  const auditMessage = audit.isError ? gymPermissionMessage(audit.error) : null;

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <h3 className="text-sm font-semibold">Changes</h3>
      {audit.isLoading ? <LoadingBlock /> : null}
      {auditMessage ? <p className="text-sm text-destructive" role="alert">{auditMessage}</p> : null}
      {audit.isError && !auditMessage ? (
        <ErrorBlock message={getErrorMessage(audit.error)} onRetry={() => void audit.refetch()} />
      ) : null}
      {audit.data && audit.data.entries.length === 0 ? <EmptyBlock title="No gym feature changes." /> : null}
      {audit.data && audit.data.entries.length > 0 ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Permission</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Actor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {audit.data.entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap">{formatDateTime(entry.createdAt)}</TableCell>
                  <TableCell>{featureLabel(entry.permission)}</TableCell>
                  <TableCell>{enabledText(entry.oldValue)}</TableCell>
                  <TableCell>{enabledText(entry.newValue)}</TableCell>
                  <TableCell>{entry.actorEmail}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PageControls
            cursor={cursor}
            nextCursor={audit.data.nextCursor}
            onFirst={() => setCursor(null)}
            onNext={() => setCursor(audit.data?.nextCursor ?? null)}
          />
        </>
      ) : null}
    </div>
  );
}
