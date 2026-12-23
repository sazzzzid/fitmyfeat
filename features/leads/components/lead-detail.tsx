"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import {
  followUpBody,
  isLeadClosed,
  leadPatch,
  noteBody,
  SOURCE_LABEL,
  STAGE_LABEL,
  trialBody,
  trialPatch,
  TRIAL_LABEL,
} from "@/features/leads/components/lead-form";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { LeadSelect } from "@/features/leads/components/lead-list";
import { MemberQueryResult } from "@/features/members";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { memberPath } from "@/constants/routes";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import {
  addLeadFollowUp,
  addLeadNote,
  addLeadTrial,
  assignLead,
  completeLeadFollowUp,
  updateLead,
  updateLeadTrial,
} from "@/features/leads/api/leads.fetchers";
import { queryKeys } from "@/lib/api/query-keys";
import { leadKeys } from "@/features/leads/api/leads.keys";
import { getStaff } from "@/lib/api/staff";
import { formatDateTime, formatDay } from "@/lib/format";
import { LEAD_STAGES, TRIAL_STATUSES, type LeadDetail, type LeadStage, type TrialStatus } from "@/features/leads/types/lead";
import { utcToday } from "@/components/owner/attendance-form";
import { useLead, useLeadHistory } from "@/features/leads/api/leads.hooks";

export function LeadDetailPanel({ leadId, canManage }: { leadId: string; canManage: boolean }) {
  const lead = useLead(leadId);
  const history = useLeadHistory(leadId);

  return (
    <div className="space-y-6">
      <MemberQueryResult isLoading={lead.isLoading} isError={lead.isError} error={lead.error} onRetry={() => void lead.refetch()}>
        {lead.data ? <LeadBody lead={lead.data} canManage={canManage} /> : null}
      </MemberQueryResult>
      <DashboardCard title="History">
        <MemberQueryResult isLoading={history.isLoading} isError={history.isError} error={history.error} onRetry={() => void history.refetch()}>
          {(history.data?.events.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No history.</p>
          ) : (
            <ul className="text-sm">
              {history.data?.events.map((event) => (
                <li key={`${event.kind}:${event.createdAt}:${event.label}`} className="flex justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <span>{event.label}</span>
                  <span className="text-muted-foreground">{formatDateTime(event.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </MemberQueryResult>
      </DashboardCard>
    </div>
  );
}

function LeadBody({ lead, canManage }: { lead: LeadDetail; canManage: boolean }) {
  const closed = isLeadClosed(lead.stage);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DashboardCard title={lead.fullName}>
        <p className="text-sm text-muted-foreground">
          {lead.contact} · {SOURCE_LABEL[lead.source]} · {STAGE_LABEL[lead.stage]}
          {lead.assignee ? ` · ${lead.assignee.fullName}` : ""}
        </p>
        {lead.lostReason ? <p className="text-sm">Lost: {lead.lostReason}</p> : null}
        {lead.memberId ? <Link href={memberPath(lead.memberId)} className="text-sm underline-offset-4 hover:underline">Linked member</Link> : null}
        {canManage ? <StageForm key={`${lead.stage}:${lead.lostReason ?? ""}:${lead.memberId ?? ""}`} lead={lead} /> : null}
      </DashboardCard>
      <DashboardCard title="Follow-ups">
        <p className="text-xs text-muted-foreground">A follow-up is a reminder on this screen. Nothing is emailed or sent by SMS.</p>
        <FollowUps lead={lead} canManage={canManage && !closed} />
      </DashboardCard>
      <DashboardCard title="Trials">
        <Trials lead={lead} canManage={canManage && !closed} />
      </DashboardCard>
      <DashboardCard title="Notes and assignee">
        {closed ? <p className="text-sm text-muted-foreground">This lead is closed. You can still change its stage.</p> : null}
        {canManage && !closed ? <NoteForm leadId={lead.id} /> : null}
        {canManage && !closed ? <AssigneeForm lead={lead} /> : null}
      </DashboardCard>
    </div>
  );
}

function StageForm({ lead }: { lead: LeadDetail }) {
  const refresh = useRefreshLead(lead.id);
  const [fullName, setFullName] = useState(lead.fullName);
  const [contact, setContact] = useState(lead.contact);
  const [stage, setStage] = useState<LeadStage>(lead.stage);
  const [lostReason, setLostReason] = useState(lead.lostReason ?? "");
  const [memberId, setMemberId] = useState(lead.memberId ?? "");
  const [clearMember, setClearMember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = leadPatch(lead, { fullName, contact, stage, lostReason, memberId, clearMember });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await updateLead(lead.id, body);
      refresh();
      toast.add({ title: "Lead updated", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" value={fullName} maxLength={80} onChange={setFullName} />
        <Field label="Contact" value={contact} maxLength={80} onChange={setContact} />
        <div className="space-y-2 sm:col-span-2">
          <Label>Stage</Label>
          <LeadSelect value={stage} onChange={(value) => setStage(value as LeadStage)}>
            {LEAD_STAGES.map((item) => <option key={item} value={item}>{STAGE_LABEL[item]}</option>)}
          </LeadSelect>
        </div>
      </div>
      {stage === "lost" ? <Field label="Reason" value={lostReason} maxLength={200} onChange={setLostReason} /> : null}
      {stage === "converted" ? (
        <>
          <Field label="Member id" value={memberId} disabled={clearMember} onChange={setMemberId} />
          <Label className="flex items-center gap-2 font-normal"><Checkbox checked={clearMember} onCheckedChange={(checked) => setClearMember(checked === true)} />Clear linked member</Label>
        </>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending}>Save lead</Button>
    </form>
  );
}

function FollowUps({ lead, canManage }: { lead: LeadDetail; canManage: boolean }) {
  const refresh = useRefreshLead(lead.id);
  const [dueOn, setDueOn] = useState(utcToday);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-3">
      {lead.followUps.length === 0 ? <p className="text-sm text-muted-foreground">No follow-ups.</p> : (
        <ul className="text-sm">
          {lead.followUps.map((item) => (
            <li key={item.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
              <p>{formatDay(item.dueOn)} · {item.status === "done" ? "Done" : "Pending"}</p>
              <p className="text-muted-foreground">{item.note}</p>
              {canManage && item.status === "pending" ? (
                <Button type="button" size="sm" variant="outline" onClick={() => void complete(item.id)}>Mark done</Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {canManage ? (
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => void add(event)}>
          <Field label="Due" type="date" value={dueOn} onChange={setDueOn} />
          <Field label="Reminder" value={note} maxLength={200} onChange={setNote} />
          <Button type="submit" className="sm:col-span-2 sm:w-fit" disabled={pending}>Schedule reminder</Button>
        </form>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );

  async function complete(id: string) {
    setPending(true);
    setError(null);
    try {
      await completeLeadFollowUp(id);
      refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    const body = followUpBody({ dueOn, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await addLeadFollowUp(lead.id, body);
      refresh();
      setNote("");
      toast.add({ title: "Reminder scheduled", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }
}

function Trials({ lead, canManage }: { lead: LeadDetail; canManage: boolean }) {
  const refresh = useRefreshLead(lead.id);
  const [trialOn, setTrialOn] = useState(utcToday);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-3">
      {lead.trials.length === 0 ? <p className="text-sm text-muted-foreground">No trials.</p> : (
        <ul className="text-sm">
          {lead.trials.map((trial) => (
            <TrialRow key={trial.id} trial={trial} canManage={canManage} onSaved={refresh} />
          ))}
        </ul>
      )}
      {canManage ? (
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => void add(event)}>
          <Field label="Date" type="date" value={trialOn} onChange={setTrialOn} />
          <Field label="Note" value={note} maxLength={200} onChange={setNote} />
          <Button type="submit" className="sm:col-span-2 sm:w-fit" disabled={pending}>Schedule trial</Button>
        </form>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </div>
  );

  async function add(event: React.FormEvent) {
    event.preventDefault();
    const body = trialBody({ trialOn, note });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await addLeadTrial(lead.id, body);
      refresh();
      setNote("");
      toast.add({ title: "Trial scheduled", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setPending(false);
    }
  }
}

function TrialRow({
  trial,
  canManage,
  onSaved,
}: {
  trial: LeadDetail["trials"][number];
  canManage: boolean;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<TrialStatus>(trial.status);
  const [note, setNote] = useState(trial.note ?? "");
  const [clearNote, setClearNote] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const body = trialPatch({ status, note, clearNote });
    if ("error" in body) {
      setError(body.error);
      return;
    }
    try {
      await updateLeadTrial(trial.id, body);
      onSaved();
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  return (
    <li className="space-y-3 border-t border-border py-3 first:border-t-0 first:pt-0">
      <p>{formatDay(trial.trialOn)} · {TRIAL_LABEL[trial.status]}{trial.note ? ` · ${trial.note}` : ""}</p>
      {canManage ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Status</Label>
            <LeadSelect value={status} onChange={(value) => setStatus(value as TrialStatus)}>
              {TRIAL_STATUSES.map((item) => <option key={item} value={item}>{TRIAL_LABEL[item]}</option>)}
            </LeadSelect>
          </div>
          <Field label="Note" value={note} disabled={clearNote} maxLength={200} onChange={setNote} />
          <Label className="flex items-center gap-2 font-normal sm:col-span-2"><Checkbox checked={clearNote} onCheckedChange={(checked) => setClearNote(checked === true)} />Clear note</Label>
          <Button type="button" size="sm" variant="outline" className="w-fit" onClick={() => void save()}>Save trial</Button>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </li>
  );
}

function NoteForm({ leadId }: { leadId: string }) {
  const refresh = useRefreshLead(leadId);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = noteBody(body);
    if (typeof parsed !== "string") {
      setError(parsed.error);
      return;
    }
    try {
      await addLeadNote(leadId, parsed);
      refresh();
      setBody("");
      toast.add({ title: "Note added", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)}>
      <Field label="Note" value={body} maxLength={200} onChange={setBody} />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit">Add note</Button>
    </form>
  );
}

function AssigneeForm({ lead }: { lead: LeadDetail }) {
  const { can } = usePermissions();
  const refresh = useRefreshLead(lead.id);
  const staff = useQuery({ queryKey: queryKeys.staff, queryFn: getStaff, enabled: can(PERMISSIONS.MANAGE_STAFF) });
  const [staffId, setStaffId] = useState(lead.assignee?.id ?? "");
  const [error, setError] = useState<string | null>(null);

  async function save(next: string | null) {
    setError(null);
    try {
      await assignLead(lead.id, next);
      refresh();
      toast.add({ title: next ? "Assignee saved" : "Assignee cleared", type: "success" });
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  }

  const people = staff.data?.staff.filter((person) => !person.disabled) ?? [];

  return (
    <div className="space-y-3">
      {can(PERMISSIONS.MANAGE_STAFF) ? (
        <div className="space-y-2">
          <Label>Assignee</Label>
          <LeadSelect value={staffId} onChange={setStaffId}>
            <option value="">No assignee</option>
            {people.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
          </LeadSelect>
        </div>
      ) : (
        <Field label="Staff id" value={staffId} onChange={setStaffId} />
      )}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" onClick={() => void save(staffId || null)}>Save assignee</Button>
        <Button type="button" variant="outline" onClick={() => void save(null)}>Clear</Button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  maxLength,
  type = "text",
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  maxLength?: number;
  type?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input type={type} value={value} maxLength={maxLength} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function useRefreshLead(leadId: string): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: leadKeys.leads });
    void client.invalidateQueries({ queryKey: leadKeys.lead(leadId) });
    void client.invalidateQueries({ queryKey: leadKeys.leadHistory(leadId) });
    void client.invalidateQueries({ queryKey: queryKeys.gymOverview });
  };
}
