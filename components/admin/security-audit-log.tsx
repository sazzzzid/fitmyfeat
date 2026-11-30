"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { auditDetailText } from "@/components/admin/platform-role-form";
import { AUDIT_CATEGORIES, auditLogQuery, isResourceId } from "@/components/admin/security-audit-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { ROUTES, organizationPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { getAuditLogs, getOrganizationActivity } from "@/lib/api/security-audit";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { AuditEntry } from "@/types/security-audit";

export function SecurityAuditLog() {
  const [category, setCategory] = useState("admin");
  const [gymId, setGymId] = useState("");
  const [applied, setApplied] = useState({ category: "admin", gymId: "" });
  const [message, setMessage] = useState<string | null>(null);
  const query = auditLogQuery(applied.category, applied.gymId);
  const logs = useQuery({
    queryKey: queryKeys.securityAuditLogs(applied.category, applied.gymId),
    queryFn: () => getAuditLogs("error" in query ? {} : query),
    enabled: !("error" in query),
  });
  const help = AUDIT_CATEGORIES.find((item) => item.value === category)?.help;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Audit log</h2>
      <form
        className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const next = auditLogQuery(category, gymId);
          if ("error" in next) {
            setMessage(next.error);
            return;
          }
          setMessage(null);
          setApplied({ category, gymId });
        }}
      >
        <ChoiceSelect
          id="audit-category"
          label="Category"
          value={category}
          items={AUDIT_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))}
          onChange={setCategory}
        />
        <FormField id="audit-gym" label="Gym id" value={gymId} autoComplete="off" onChange={(event) => setGymId(event.target.value)} />
        <Button type="submit">Apply</Button>
      </form>
      {help ? <p className="text-sm text-muted-foreground">{help}</p> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {logs.isPending ? <LoadingBlock /> : null}
      {logs.isError ? <ErrorBlock message={getErrorMessage(logs.error)} onRetry={() => void logs.refetch()} /> : null}
      {logs.data && logs.data.entries.length === 0 ? <EmptyBlock title="No audit rows." /> : null}
      {logs.data ? <AuditEntries entries={logs.data.entries} /> : null}
    </section>
    <OrganizationActivity />
    </div>
  );
}

export function AuditEntries({ entries }: { entries: AuditEntry[] }) {
  return (
    <ul className="text-sm">
      {entries.map((entry) => {
        const detail = auditDetailText(detailRecord(entry.detail));
        return (
          <li key={entry.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
            <p className="font-medium">{entry.action}</p>
            <p className="text-muted-foreground">{entry.actorEmail} · {formatDateTime(entry.createdAt)}</p>
            <p className="flex flex-wrap gap-3">
              {entry.gymId ? <Link href={organizationPath(entry.gymId)} className="underline-offset-4 hover:underline">Organization</Link> : null}
              {entry.targetType === "support" ? (
                <Link href={ROUTES.adminSupport} className="underline-offset-4 hover:underline">Ticket {entry.targetId}</Link>
              ) : null}
            </p>
            {detail ? <p>{detail}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

function OrganizationActivity() {
  const queryClient = useQueryClient();
  const [gymId, setGymId] = useState("");
  const [opened, setOpened] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const activity = useQuery({
    queryKey: queryKeys.securityAuditActivity(opened ?? ""),
    queryFn: async () => {
      const result = await getOrganizationActivity(opened ?? "");
      await queryClient.invalidateQueries({ queryKey: queryKeys.securityDataAccess });
      return result;
    },
    enabled: opened !== null,
  });

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h3 className="text-base font-semibold">Organization activity</h3>
      <p className="text-sm text-muted-foreground">
        Opening this list records a data-access view. The full paged history stays on the organization screen.
      </p>
      <form
        className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!isResourceId(gymId)) {
            setMessage("Audit values are not valid");
            return;
          }
          setMessage(null);
          if (opened === gymId) {
            void queryClient.invalidateQueries({ queryKey: queryKeys.securityAuditActivity(gymId) });
          } else {
            setOpened(gymId);
          }
        }}
      >
        <FormField id="activity-gym" label="Gym id" value={gymId} autoComplete="off" onChange={(event) => setGymId(event.target.value)} />
        <Button type="submit">Open activity</Button>
      </form>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {opened ? <Link href={organizationPath(opened)} className="text-sm underline-offset-4 hover:underline">Full organization history</Link> : null}
      {activity.isPending && opened ? <LoadingBlock /> : null}
      {activity.isError ? <ErrorBlock message={getErrorMessage(activity.error)} onRetry={() => void activity.refetch()} /> : null}
      {activity.data && activity.data.entries.length === 0 ? <EmptyBlock title="No activity." /> : null}
      {activity.data ? <AuditEntries entries={activity.data.entries} /> : null}
    </section>
  );
}

function detailRecord(detail: AuditEntry["detail"]): Record<string, unknown> | null {
  if (!detail || typeof detail !== "object" || Array.isArray(detail)) {
    return null;
  }
  return detail;
}
