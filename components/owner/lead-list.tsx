"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { leadCreate, SOURCE_LABEL, STAGE_LABEL } from "@/components/owner/lead-form";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { MemberQueryResult } from "@/components/owner/member-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { createLead, getLeadConversion, getLeads } from "@/lib/api/leads";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDay } from "@/lib/format";
import { LEAD_SOURCES, LEAD_STAGES, type LeadSource, type LeadStage } from "@/types/lead";

export function LeadList({
  canCreate,
  onSelect,
}: {
  canCreate: boolean;
  onSelect: (id: string) => void;
}) {
  const [stage, setStage] = useState<"" | LeadStage>("");
  const [source, setSource] = useState<"" | LeadSource>("");
  const leads = useQuery({
    queryKey: queryKeys.leadsList(stage, source),
    queryFn: () => getLeads({ stage: stage || undefined, source: source || undefined }),
   
  });

  const count = leads.data?.leads.length ?? 0;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <DashboardCard title="Leads">
        <div className="grid gap-3 sm:grid-cols-2">
          <Filter label="Stage" value={stage} onChange={(value) => setStage(value as "" | LeadStage)} options={LEAD_STAGES.map((item) => ({ value: item, label: STAGE_LABEL[item] }))} />
          <Filter label="Source" value={source} onChange={(value) => setSource(value as "" | LeadSource)} options={LEAD_SOURCES.map((item) => ({ value: item, label: SOURCE_LABEL[item] }))} />
        </div>
        <MemberQueryResult isLoading={leads.isLoading} isError={leads.isError} error={leads.error} onRetry={() => void leads.refetch()}>
          {count === 0 ? (
            <p className="text-sm text-muted-foreground">No leads.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{count === 1 ? "1 lead" : `${count} leads`}</p>
              <ul className="text-sm">
                {leads.data?.leads.map((lead) => (
                  <li key={lead.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                    <button type="button" className="w-full text-left" onClick={() => onSelect(lead.id)}>
                      <span className="font-medium">{lead.fullName}</span>
                      <span className="mt-0.5 block text-muted-foreground">
                        {STAGE_LABEL[lead.stage]} · {SOURCE_LABEL[lead.source]}
                        {lead.nextFollowUp ? ` · Follow up ${formatDay(lead.nextFollowUp)}` : ""}
                        {lead.assignee ? ` · ${lead.assignee.fullName}` : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </MemberQueryResult>
      </DashboardCard>
      <div className="space-y-6">
        {canCreate ? <CreateLead /> : null}
        <ConversionReport />
      </div>
    </div>
  );
}

export function CreateLead() {
  const client = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [source, setSource] = useState<LeadSource>("manual");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = leadCreate({ fullName, contact, source, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await createLead(body);
      void client.invalidateQueries({ queryKey: queryKeys.leads });
      void client.invalidateQueries({ queryKey: queryKeys.gymOverview });
      setFullName("");
      setContact("");
      setNote("");
      toast.add({ title: "Lead added", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="New lead">
      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        <Field label="Name" value={fullName} maxLength={80} onChange={setFullName} />
        <Field label="Contact" value={contact} maxLength={80} onChange={setContact} />
        <div className="space-y-2">
          <Label>Source</Label>
          <LeadSelect value={source} onChange={(value) => setSource(value as LeadSource)}>
            {LEAD_SOURCES.map((item) => <option key={item} value={item}>{SOURCE_LABEL[item]}</option>)}
          </LeadSelect>
        </div>
        <Field label="Note" value={note} maxLength={200} onChange={setNote} />
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit" disabled={pending}>Add lead</Button>
      </form>
    </DashboardCard>
  );
}

export function ConversionReport() {
  const report = useQuery({ queryKey: queryKeys.leadReport, queryFn: getLeadConversion });
  return (
    <DashboardCard title="Conversion">
      <MemberQueryResult isLoading={report.isLoading} isError={report.isError} error={report.error} onRetry={() => void report.refetch()}>
        {report.data ? (
          <div className="space-y-4 text-sm">
            <p className="text-2xl font-semibold tabular-nums">{formatCount(report.data.conversionPercent)}%</p>
            <p className="text-muted-foreground">{formatCount(report.data.converted)} of {formatCount(report.data.total)} converted</p>
            <CountList title="Stage" rows={LEAD_STAGES.map((stage) => ({ label: STAGE_LABEL[stage], count: report.data?.byStage[stage] ?? 0 }))} />
            <CountList title="Source" rows={LEAD_SOURCES.map((source) => ({ label: SOURCE_LABEL[source], count: report.data?.bySource[source] ?? 0 }))} />
          </div>
        ) : null}
      </MemberQueryResult>
    </DashboardCard>
  );
}

function CountList({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  return (
    <div>
      <p className="font-medium">{title}</p>
      <ul>
        {rows.map((row) => (
          <li key={row.label} className="flex justify-between gap-3 border-t border-border py-2 first:border-t-0">
            <span>{row.label}</span>
            <span className="tabular-nums">{formatCount(row.count)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <LeadSelect value={value} onChange={onChange}>
        <option value="">All</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </LeadSelect>
    </div>
  );
}

export function LeadSelect({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-0 pr-10 pl-2.5 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength?: number; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
