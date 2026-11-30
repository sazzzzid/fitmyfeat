"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { clientLogBody, formatMib, formatUptime, redisText } from "@/components/admin/technical-operations-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusPill } from "@/components/layout/status-pill";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import {
  createOperationsLog,
  getMonitoring,
  getOperationsJobs,
  getOperationsLogs,
  getOperationsSecurity,
} from "@/lib/api/technical-operations";
import { formatCount, formatDateTime } from "@/lib/format";
import type { MonitoringSnapshot } from "@/types/technical-operations";

const REFRESH_MS = 15_000;

export function TechnicalMonitoring() {
  const monitoring = useQuery({
    queryKey: queryKeys.technicalMonitoring,
    queryFn: getMonitoring,
    refetchInterval: REFRESH_MS,
  });

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">This process</h2>
          <Button type="button" variant="outline" onClick={() => void monitoring.refetch()} disabled={monitoring.isFetching}>
            Refresh
          </Button>
        </div>
        {monitoring.isPending ? <LoadingBlock /> : null}
        {monitoring.isError ? <ErrorBlock message={getErrorMessage(monitoring.error)} onRetry={() => void monitoring.refetch()} /> : null}
        {monitoring.data ? <Snapshot snapshot={monitoring.data} /> : null}
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Logs />
        <Jobs />
      </div>
      <Security />
    </div>
  );
}

function Snapshot({ snapshot }: { snapshot: MonitoringSnapshot }) {
  const [one, five, fifteen] = snapshot.server.loadAverage;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <Fact label="API" value="Up · this process" detail={`Uptime ${formatUptime(snapshot.api.uptimeSeconds)}`} />
        <Fact
          label="Requests"
          value={formatCount(snapshot.api.usage.totalRequests)}
          detail={`${formatCount(snapshot.api.usage.successCount)} succeeded · ${formatCount(snapshot.api.usage.clientErrorCount)} client errors · ${formatCount(snapshot.api.usage.serverErrorCount)} server errors`}
        />
        <Fact label="Server" value="This process" detail={`${snapshot.server.cpuCount} CPUs · sampled ${formatDateTime(snapshot.server.sampledAt)}`} />
        <Fact label="Load" value={`${one} · ${five} · ${fifteen}`} detail="1, 5, and 15 minutes" />
        <Fact label="Memory" value={formatMib(snapshot.server.memory.processRssBytes)} detail={`Heap ${formatMib(snapshot.server.memory.heapUsedBytes)} · free ${formatMib(snapshot.server.memory.freeBytes)} of ${formatMib(snapshot.server.memory.totalBytes)}`} />
        <Fact
          label="Database"
          value={snapshot.database.status === "up" ? "Up" : "Down"}
          detail={`${snapshot.database.latencyMs === null ? "No latency" : `${snapshot.database.latencyMs} ms`} · ${snapshot.database.connections === null ? "Connections unknown" : `${formatCount(snapshot.database.connections)} connections`}`}
        />
        <Fact label="Storage" value={formatMib(snapshot.storage.bytes)} detail={`${formatCount(snapshot.storage.fileCount)} files · local · policy ${formatMib(snapshot.storage.maxUploadBytes)}`} />
        <Fact label="Environment" value={snapshot.environment.environmentLabel} detail={`Recorded label. The live process is ${snapshot.environment.runtimeEnvironment}.`} />
      </div>
      <div className="space-y-2">
        <StatusPill label={snapshot.redis.status === "not_configured" ? "Redis not configured" : "Redis not checked"} tone="muted" />
        <p className="text-sm text-muted-foreground">{redisText(snapshot.redis.status)}</p>
      </div>
      <p className="text-sm text-muted-foreground">There is no job queue. The queue driver is none and its status is not configured.</p>
    </div>
  );
}

function Fact({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-border px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
      <p className="text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function Logs() {
  const queryClient = useQueryClient();
  const logs = useQuery({ queryKey: queryKeys.technicalLogs, queryFn: getOperationsLogs });
  const [level, setLevel] = useState("error");
  const [message, setMessage] = useState("");
  const [path, setPath] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h3 className="text-base font-semibold">Logs</h3>
      {logs.isPending ? <LoadingBlock /> : null}
      {logs.isError ? <ErrorBlock message={getErrorMessage(logs.error)} onRetry={() => void logs.refetch()} /> : null}
      {logs.data && logs.data.backend.length === 0 && logs.data.frontend.length === 0 ? <EmptyBlock title="No log lines." /> : null}
      {logs.data && logs.data.backend.length > 0 ? (
        <ul className="text-sm">
          {logs.data.backend.map((entry) => (
            <li key={`${entry.occurredAt}:${entry.method}:${entry.path}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              {formatDateTime(entry.occurredAt)} · {entry.statusCode} {entry.method} {entry.path}
            </li>
          ))}
        </ul>
      ) : null}
      {logs.data && logs.data.frontend.length > 0 ? (
        <ul className="text-sm">
          {logs.data.frontend.map((entry) => (
            <li key={entry.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              {entry.level} · {entry.message}
              {entry.path ? ` · ${entry.path}` : ""} · {entry.actorEmail} · {formatDateTime(entry.createdAt)}
            </li>
          ))}
        </ul>
      ) : null}
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const body = clientLogBody({ level, message, path });
          if ("error" in body) {
            setNotice(body.error);
            return;
          }
          setPending(true);
          setNotice(null);
          void createOperationsLog(body)
            .then(async () => {
              setMessage("");
              setPath("");
              toast.add({ title: "Log recorded", type: "success" });
              await queryClient.invalidateQueries({ queryKey: queryKeys.technicalLogs });
            })
            .catch((error: unknown) => setNotice(getErrorMessage(error)))
            .finally(() => setPending(false));
        }}
      >
        {notice ? <p className="text-sm text-destructive" role="alert">{notice}</p> : null}
        <ChoiceSelect
          id="log-level"
          label="Level"
          value={level}
          items={[{ value: "info", label: "Info" }, { value: "warn", label: "Warn" }, { value: "error", label: "Error" }]}
          onChange={setLevel}
        />
        <FormField id="log-message" label="Message" value={message} onChange={(event) => setMessage(event.target.value)} />
        <FormField id="log-path" label="Path" value={path} onChange={(event) => setPath(event.target.value)} />
        <Button type="submit" className="sm:w-fit" disabled={pending}>{pending ? "Recording" : "Record log"}</Button>
      </form>
    </section>
  );
}

function Jobs() {
  const jobs = useQuery({ queryKey: queryKeys.technicalJobs, queryFn: getOperationsJobs });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h3 className="text-base font-semibold">Jobs</h3>
      {jobs.isPending ? <LoadingBlock /> : null}
      {jobs.isError ? <ErrorBlock message={getErrorMessage(jobs.error)} onRetry={() => void jobs.refetch()} /> : null}
      {jobs.data?.map((job) => (
        <div key={job.code} className="border-t border-border py-3 text-sm first:border-t-0 first:pt-0">
          <p className="font-medium">{job.code}</p>
          <p className="text-muted-foreground">{job.schedule} · {job.timeZone}</p>
          {job.lastRun ? (
            <p>
              {job.lastRun.status} · started {formatDateTime(job.lastRun.startedAt)} · finished {formatDateTime(job.lastRun.finishedAt)}
            </p>
          ) : (
            <p className="text-muted-foreground">Has not finished a run.</p>
          )}
        </div>
      ))}
    </section>
  );
}

function Security() {
  const security = useQuery({ queryKey: queryKeys.technicalSecurity, queryFn: getOperationsSecurity });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h3 className="text-base font-semibold">Security</h3>
      {security.isPending ? <LoadingBlock /> : null}
      {security.isError ? <ErrorBlock message={getErrorMessage(security.error)} onRetry={() => void security.refetch()} /> : null}
      {security.data ? (
        <>
          <p className="text-sm text-muted-foreground">Last {security.data.windowHours} hours</p>
          <p className="text-sm">
            {formatCount(security.data.invalidCredentialCount)} invalid credentials · {formatCount(security.data.disabledCount)} disabled · {formatCount(security.data.lockedCount)} locked
          </p>
          {security.data.recent.length === 0 ? <EmptyBlock title="No failed sign-in attempts." /> : null}
          <ul className="text-sm">
            {security.data.recent.map((event) => (
              <li key={`${event.createdAt}:${event.email}:${event.result}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                {formatDateTime(event.createdAt)} · {event.result} · {event.email}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
