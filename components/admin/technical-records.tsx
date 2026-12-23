"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { backupBody, deploymentBody, incidentBody, restoreBody } from "@/components/admin/technical-operations-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import {
  completeRestore,
  createBackup,
  createDeployment,
  createIncident,
  createRestore,
  getBackups,
  getDeployments,
  getIncidents,
  getRestores,
  rejectRestore,
  resolveIncident,
} from "@/lib/api/technical-operations";
import { formatDateTime } from "@/lib/format";

export function TechnicalRecords() {
  const { can } = usePermissions();
  const canManage = can(PERMISSIONS.MANAGE_ROLES);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Backups canManage={canManage} />
      <Restores canManage={canManage} />
      <Deployments canManage={canManage} />
      <Incidents canManage={canManage} />
    </div>
  );
}

function Backups({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient();
  const backups = useQuery({ queryKey: queryKeys.technicalBackups, queryFn: getBackups });
  const [label, setLabel] = useState("");
  const [status, setStatus] = useState("recorded");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Backup records</h2>
      <p className="text-sm text-muted-foreground">This records that a backup exists. It does not upload a dump or offer a download.</p>
      {backups.isPending ? <LoadingBlock /> : null}
      {backups.isError ? <ErrorBlock message={getErrorMessage(backups.error)} onRetry={() => void backups.refetch()} /> : null}
      {backups.data && backups.data.backups.length === 0 ? <EmptyBlock title="No backup records." /> : null}
      <ul className="text-sm">
        {backups.data?.backups.map((row) => (
          <li key={row.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {row.label} · {row.status} · {row.actorEmail} · {formatDateTime(row.createdAt)}
            {row.note ? ` · ${row.note}` : ""}
          </li>
        ))}
      </ul>
      {canManage ? (
        <form
          className="grid gap-3 sm:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = backupBody({ label, status, note });
            if ("error" in body) {
              setMessage(body.error);
              return;
            }
            setPending(true);
            setMessage(null);
            void createBackup(body)
              .then(async () => {
                setLabel("");
                setNote("");
                toast.add({ title: "Backup recorded", type: "success" });
                await queryClient.invalidateQueries({ queryKey: queryKeys.technicalBackups });
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(false));
          }}
        >
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <FormField id="backup-label" label="Label" value={label} onChange={(event) => setLabel(event.target.value)} />
          <ChoiceSelect
            id="backup-status"
            label="Status"
            value={status}
            items={[{ value: "recorded", label: "Recorded" }, { value: "verified", label: "Verified" }, { value: "failed", label: "Failed" }]}
            onChange={setStatus}
          />
          <FormField id="backup-note" label="Note" value={note} onChange={(event) => setNote(event.target.value)} />
          <Button type="submit" className="sm:w-fit" disabled={pending}>{pending ? "Recording" : "Record backup"}</Button>
        </form>
      ) : null}
    </section>
  );
}

function Restores({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient();
  const restores = useQuery({ queryKey: queryKeys.technicalRestores, queryFn: getRestores });
  const backups = useQuery({ queryKey: queryKeys.technicalBackups, queryFn: getBackups, enabled: canManage });
  const [backupId, setBackupId] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const options = backups.data?.backups ?? [];
  const selected = options.some((row) => row.id === backupId) ? backupId : (options[0]?.id ?? "none");

  async function change(id: string, action: "reject" | "complete") {
    setPending(id);
    setMessage(null);
    try {
      await (action === "reject" ? rejectRestore(id) : completeRestore(id));
      await queryClient.invalidateQueries({ queryKey: queryKeys.technicalRestores });
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Restore records</h2>
      <p className="text-sm text-muted-foreground">A completed record is still not executed. The database is not replaced.</p>
      {restores.isPending ? <LoadingBlock /> : null}
      {restores.isError ? <ErrorBlock message={getErrorMessage(restores.error)} onRetry={() => void restores.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {restores.data && restores.data.restores.length === 0 ? <EmptyBlock title="No restore records." /> : null}
      <ul className="text-sm">
        {restores.data?.restores.map((row) => (
          <li key={row.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <p>
              {row.status} · {row.executed ? "Executed" : "Recorded · Not executed"} · {row.actorEmail} · {formatDateTime(row.createdAt)}
              {row.note ? ` · ${row.note}` : ""}
            </p>
            {canManage && row.status === "requested" ? (
              <div className="mt-2 flex gap-2">
                <Button type="button" variant="outline" disabled={pending !== null} onClick={() => void change(row.id, "reject")}>Reject</Button>
                <Button type="button" variant="outline" disabled={pending !== null} onClick={() => void change(row.id, "complete")}>Complete</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {canManage ? (
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = restoreBody({ backupId: selected, confirmation, note });
            if ("error" in body) {
              setMessage(body.error);
              return;
            }
            setPending("create");
            setMessage(null);
            void createRestore(body)
              .then(async () => {
                setConfirmation("");
                setNote("");
                toast.add({ title: "Restore recorded", type: "success" });
                await queryClient.invalidateQueries({ queryKey: queryKeys.technicalRestores });
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(null));
          }}
        >
          <ChoiceSelect
            id="restore-backup"
            label="Backup"
            value={selected}
            items={options.length > 0 ? options.map((row) => ({ value: row.id, label: row.label })) : [{ value: "none", label: "No backup" }]}
            onChange={setBackupId}
          />
          <FormField id="restore-confirmation" label="Type RESTORE to confirm" value={confirmation} autoComplete="off" onChange={(event) => setConfirmation(event.target.value)} />
          <FormField id="restore-note" label="Note" value={note} onChange={(event) => setNote(event.target.value)} />
          <Button type="submit" disabled={pending !== null || selected === "none"}>{pending === "create" ? "Recording" : "Record restore"}</Button>
        </form>
      ) : null}
    </section>
  );
}

function Deployments({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient();
  const deployments = useQuery({ queryKey: queryKeys.technicalDeployments, queryFn: getDeployments });
  const [environmentLabel, setEnvironmentLabel] = useState("production");
  const [version, setVersion] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Deployment records</h2>
      <p className="text-sm text-muted-foreground">This records a version. It does not deploy a release.</p>
      {deployments.isPending ? <LoadingBlock /> : null}
      {deployments.isError ? <ErrorBlock message={getErrorMessage(deployments.error)} onRetry={() => void deployments.refetch()} /> : null}
      {deployments.data && deployments.data.deployments.length === 0 ? <EmptyBlock title="No deployment records." /> : null}
      <ul className="text-sm">
        {deployments.data?.deployments.map((row) => (
          <li key={row.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            {row.environmentLabel} · {row.version} · {row.deployed ? "Deployed" : "Recorded · Not deployed"} · {row.actorEmail} · {formatDateTime(row.deployedAt)}
            {row.note ? ` · ${row.note}` : ""}
          </li>
        ))}
      </ul>
      {canManage ? (
        <form
          className="grid gap-3 sm:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = deploymentBody({ environmentLabel, version, note });
            if ("error" in body) {
              setMessage(body.error);
              return;
            }
            setPending(true);
            setMessage(null);
            void createDeployment(body)
              .then(async () => {
                setVersion("");
                setNote("");
                toast.add({ title: "Deployment recorded", type: "success" });
                await queryClient.invalidateQueries({ queryKey: queryKeys.technicalDeployments });
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(false));
          }}
        >
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <ChoiceSelect
            id="deployment-environment"
            label="Recorded environment"
            value={environmentLabel}
            items={[{ value: "production", label: "Production" }, { value: "staging", label: "Staging" }]}
            onChange={setEnvironmentLabel}
          />
          <FormField id="deployment-version" label="Version" value={version} onChange={(event) => setVersion(event.target.value)} />
          <FormField id="deployment-note" label="Note" value={note} onChange={(event) => setNote(event.target.value)} />
          <Button type="submit" className="sm:w-fit" disabled={pending}>{pending ? "Recording" : "Record deployment"}</Button>
        </form>
      ) : null}
    </section>
  );
}

function Incidents({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient();
  const incidents = useQuery({ queryKey: queryKeys.technicalIncidents, queryFn: getIncidents });
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("minor");
  const [summary, setSummary] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Incidents</h2>
      {incidents.isPending ? <LoadingBlock /> : null}
      {incidents.isError ? <ErrorBlock message={getErrorMessage(incidents.error)} onRetry={() => void incidents.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {incidents.data && incidents.data.incidents.length === 0 ? <EmptyBlock title="No incidents." /> : null}
      <ul className="text-sm">
        {incidents.data?.incidents.map((row) => (
          <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
            <p className="font-medium">{row.title} · {row.severity} · {row.status}</p>
            <p>{row.summary}</p>
            <p className="text-muted-foreground">
              Opened {formatDateTime(row.openedAt)}
              {row.resolvedAt ? ` · resolved ${formatDateTime(row.resolvedAt)}` : ""} · {row.actorEmail}
            </p>
            {canManage && row.status === "open" ? (
              <Button
                type="button"
                variant="outline"
                className="mt-2"
                disabled={pending !== null}
                onClick={() => {
                  setPending(row.id);
                  setMessage(null);
                  void resolveIncident(row.id)
                    .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.technicalIncidents }))
                    .catch((error: unknown) => setMessage(getErrorMessage(error)))
                    .finally(() => setPending(null));
                }}
              >
                Resolve
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {canManage ? (
        <form
          className="grid gap-3 sm:grid-cols-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = incidentBody({ title, severity, summary });
            if ("error" in body) {
              setMessage(body.error);
              return;
            }
            setPending("create");
            setMessage(null);
            void createIncident(body)
              .then(async () => {
                setTitle("");
                setSummary("");
                toast.add({ title: "Incident recorded", type: "success" });
                await queryClient.invalidateQueries({ queryKey: queryKeys.technicalIncidents });
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(null));
          }}
        >
          <FormField id="incident-title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <ChoiceSelect
            id="incident-severity"
            label="Severity"
            value={severity}
            items={[{ value: "info", label: "Info" }, { value: "minor", label: "Minor" }, { value: "major", label: "Major" }]}
            onChange={setSeverity}
          />
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="incident-summary">Summary</Label>
            <Textarea id="incident-summary" value={summary} onChange={(event) => setSummary(event.target.value)} />
          </div>
          <Button type="submit" disabled={pending !== null}>{pending === "create" ? "Recording" : "Record incident"}</Button>
        </form>
      ) : null}
    </section>
  );
}
