"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { isResourceId } from "@/components/admin/security-audit-form";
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
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { organizationPath, userPath } from "@/constants/routes";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import {
  getApiAccess,
  getAuditLogins,
  getAuditSessions,
  getDataAccess,
  getSecurityAlerts,
  getUserAuditLogins,
  revokeAuditSession,
} from "@/lib/api/security-audit";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { AuditSession } from "@/types/security-audit";

export function SecurityAuditAccess() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Logins result="" title="Logins" empty="No sign-ins." />
      <Logins result="invalid_credentials" title="Failed logins" empty="No failed sign-ins." />
      <AccountLogins />
      <Alerts />
      <Sessions />
      <ApiAccess />
      <DataAccess />
    </div>
  );
}

function Logins({ result, title, empty }: { result: "" | "invalid_credentials"; title: string; empty: string }) {
  const logins = useQuery({
    queryKey: queryKeys.securityLogins(result),
    queryFn: () => getAuditLogins(result || undefined),
  });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {logins.isPending ? <LoadingBlock /> : null}
      {logins.isError ? <ErrorBlock message={getErrorMessage(logins.error)} onRetry={() => void logins.refetch()} /> : null}
      {logins.data && logins.data.logins.length === 0 ? <EmptyBlock title={empty} /> : null}
      <ul className="text-sm">
        {logins.data?.logins.map((login) => (
          <li key={login.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {login.result} · {login.email} · {formatDateTime(login.createdAt)}
          </li>
        ))}
      </ul>
    </section>
  );
}

function AccountLogins() {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState("");
  const [opened, setOpened] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const logins = useQuery({
    queryKey: queryKeys.securityUserLogins(opened ?? ""),
    queryFn: async () => {
      const result = await getUserAuditLogins(opened ?? "");
      await queryClient.invalidateQueries({ queryKey: queryKeys.securityDataAccess });
      return result;
    },
    enabled: opened !== null,
  });

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Account logins</h2>
      <p className="text-sm text-muted-foreground">Opening this list records a data-access view. The rows do not include an email address.</p>
      <form
        className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!isResourceId(userId)) {
            setMessage("Audit values are not valid");
            return;
          }
          setMessage(null);
          if (opened === userId) {
            void queryClient.invalidateQueries({ queryKey: queryKeys.securityUserLogins(userId) });
          } else {
            setOpened(userId);
          }
        }}
      >
        <FormField id="login-user" label="User id" value={userId} autoComplete="off" onChange={(event) => setUserId(event.target.value)} />
        <Button type="submit">Open logins</Button>
      </form>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {opened ? <Link href={userPath(opened)} className="text-sm underline-offset-4 hover:underline">User</Link> : null}
      {logins.isPending && opened ? <LoadingBlock /> : null}
      {logins.isError ? <ErrorBlock message={getErrorMessage(logins.error)} onRetry={() => void logins.refetch()} /> : null}
      {logins.data && logins.data.logins.length === 0 ? <EmptyBlock title="No sign-ins for this account." /> : null}
      <ul className="text-sm">
        {logins.data?.logins.map((login) => (
          <li key={login.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">{login.result} · {formatDateTime(login.createdAt)}</li>
        ))}
      </ul>
    </section>
  );
}

function Alerts() {
  const alerts = useQuery({ queryKey: queryKeys.securityAlerts, queryFn: getSecurityAlerts });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Alerts</h2>
      {alerts.isPending ? <LoadingBlock /> : null}
      {alerts.isError ? <ErrorBlock message={getErrorMessage(alerts.error)} onRetry={() => void alerts.refetch()} /> : null}
      {alerts.data && alerts.data.alerts.length === 0 ? <EmptyBlock title="No alerts." /> : null}
      <ul className="text-sm">
        {alerts.data?.alerts.map((alert, index) => (
          <li key={`${alert.kind}:${alert.email ?? "unknown"}:${index}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {alert.kind === "repeated_failed_sign_in"
              ? `${alert.email ?? "Unknown account"} · ${alert.count} invalid sign-ins in ${alert.windowMinutes} minutes`
              : `${alert.kind === "locked_sign_in" ? "Locked" : "Disabled"} · ${alert.email} · ${formatDateTime(alert.createdAt)}`}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sessions() {
  const { can } = usePermissions();
  const canRevoke = can(PERMISSIONS.MANAGE_USERS);
  const queryClient = useQueryClient();
  const sessions = useQuery({ queryKey: queryKeys.securitySessions, queryFn: getAuditSessions });
  const [selected, setSelected] = useState<AuditSession | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5 lg:col-span-2">
      <h2 className="text-base font-semibold">Sessions</h2>
      {sessions.isPending ? <LoadingBlock /> : null}
      {sessions.isError ? <ErrorBlock message={getErrorMessage(sessions.error)} onRetry={() => void sessions.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {sessions.data && sessions.data.sessions.length === 0 ? <EmptyBlock title="No sessions." /> : null}
      <ul className="text-sm">
        {sessions.data?.sessions.map((session) => (
          <li key={session.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <p>{session.email} · {formatDateTime(session.createdAt)} · {session.revokedAt ? `revoked ${formatDateTime(session.revokedAt)}` : "open"}</p>
            {canRevoke && session.revokedAt === null ? (
              <Button type="button" variant="outline" className="mt-2" onClick={() => setSelected(session)}>Revoke</Button>
            ) : null}
          </li>
        ))}
      </ul>
      <AlertDialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this session?</AlertDialogTitle>
            <AlertDialogDescription>
              {selected ? `${selected.email} will need to sign in again. This also records a session revoked audit row.` : "This session will end."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={pending || selected === null}
              onClick={() => {
                if (!selected) {
                  return;
                }
                setPending(true);
                setMessage(null);
                void revokeAuditSession(selected.id)
                  .then(async () => {
                    toast.add({ title: "Session revoked", type: "success" });
                    setSelected(null);
                    await queryClient.invalidateQueries({ queryKey: queryKeys.securitySessions });
                    await queryClient.invalidateQueries({ queryKey: ["security-audit", "logs"] });
                  })
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setPending(false));
              }}
            >
              {pending ? "Revoking" : "Revoke session"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function ApiAccess() {
  const access = useQuery({ queryKey: queryKeys.securityApiAccess, queryFn: getApiAccess });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">API access</h2>
      <p className="text-sm text-muted-foreground">
        The newest 30 completed requests in this server process. The path has no query string. The list is empty after a restart and is not a permanent access record.
      </p>
      {access.isPending ? <LoadingBlock /> : null}
      {access.isError ? <ErrorBlock message={getErrorMessage(access.error)} onRetry={() => void access.refetch()} /> : null}
      {access.data ? <p className="text-sm text-muted-foreground">Scope: {access.data.scope}</p> : null}
      {access.data && access.data.entries.length === 0 ? <EmptyBlock title="No requests in this process." /> : null}
      <ul className="text-sm">
        {access.data?.entries.map((entry) => (
          <li key={`${entry.occurredAt}:${entry.method}:${entry.path}:${entry.statusCode}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {formatDateTime(entry.occurredAt)} · {entry.statusCode} {entry.method} {entry.path}
          </li>
        ))}
      </ul>
    </section>
  );
}

function DataAccess() {
  const records = useQuery({ queryKey: queryKeys.securityDataAccess, queryFn: getDataAccess });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Data access</h2>
      <p className="text-sm text-muted-foreground">A row is recorded when an operator opens organization activity or an account’s login list.</p>
      {records.isPending ? <LoadingBlock /> : null}
      {records.isError ? <ErrorBlock message={getErrorMessage(records.error)} onRetry={() => void records.refetch()} /> : null}
      {records.data && records.data.records.length === 0 ? <EmptyBlock title="No data-access records." /> : null}
      <ul className="text-sm">
        {records.data?.records.map((record) => (
          <li key={record.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {record.action} · {record.resourceType} · {record.actorEmail} · {formatDateTime(record.createdAt)} ·{" "}
            <Link
              href={record.resourceType === "organization" ? organizationPath(record.resourceId) : userPath(record.resourceId)}
              className="underline-offset-4 hover:underline"
            >
              {record.resourceType === "organization" ? "Organization" : "User"}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
