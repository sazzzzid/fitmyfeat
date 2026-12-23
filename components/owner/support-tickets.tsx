"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { noteBody, resolutionBody, ticketClosed, ticketCreate, ticketPatch } from "@/components/owner/support-form";
import { MemberChoice, SupportSelect } from "@/components/owner/support-members";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { MemberQueryResult } from "@/components/owner/member-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { addSupportNote, createSupportTicket, getSupportTicket, getSupportTickets, resolveSupportTicket, updateSupportTicket } from "@/lib/api/member-support";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { SupportTicketDetail, TicketPriority } from "@/types/member-support";

const KIND_LABEL = { complaint: "Complaint", request: "Request" } as const;
const PRIORITY_LABEL = { low: "Low", normal: "Normal", high: "High" } as const;
const STATUS_LABEL = { open: "Open", in_progress: "In progress", resolved: "Resolved", closed: "Closed" } as const;

export function SupportTickets({ canView, canCreate, canManage }: { canView: boolean; canCreate: boolean; canManage: boolean }) {
  const client = useQueryClient();
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const [selected, setSelected] = useState("");
  const tickets = useQuery({
    queryKey: queryKeys.memberSupportTickets(status, kind),
    queryFn: () => getSupportTickets({
      ...(status === "open" || status === "in_progress" || status === "resolved" || status === "closed" ? { status } : {}),
      ...(kind === "complaint" || kind === "request" ? { kind } : {}),
    }),
    enabled: canView,
   
  });

  return (
    <DashboardCard title="Tickets">
      <p className="text-sm text-muted-foreground">Complaints and requests stay on this screen. Nothing is emailed or sent.</p>
      {canCreate ? <TicketForm onCreated={() => void client.invalidateQueries({ queryKey: ["member-support", "tickets"] })} /> : null}
      {canView ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Status" value={status} options={{ "": "All", ...STATUS_LABEL }} onChange={setStatus} />
            <Select label="Kind" value={kind} options={{ "": "All", ...KIND_LABEL }} onChange={setKind} />
          </div>
          <MemberQueryResult isLoading={tickets.isLoading} isError={tickets.isError} error={tickets.error} onRetry={() => void tickets.refetch()}>
            <ul className="text-sm">
              {tickets.data?.tickets.map((ticket) => (
                <li key={ticket.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <span>
                    <span className="font-medium">{ticket.subject}</span>
                    <span className="mt-0.5 block text-muted-foreground">{ticket.fullName} · {KIND_LABEL[ticket.kind]} · {STATUS_LABEL[ticket.status]}</span>
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelected(ticket.id)}>Open</Button>
                </li>
              ))}
            </ul>
          </MemberQueryResult>
          {selected ? <TicketDetail id={selected} canManage={canManage} /> : null}
        </>
      ) : null}
    </DashboardCard>
  );
}

function TicketForm({ onCreated }: { onCreated: () => void }) {
  const [draft, setDraft] = useState({ memberId: "", kind: "request", subject: "", body: "", priority: "normal" });
  const [error, setError] = useState<string | null>(null);
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      const body = ticketCreate(draft);
      if ("error" in body) return setError(body.error ?? "Support values are not valid");
      setError(null);
      void createSupportTicket(body).then(() => {
        setDraft({ memberId: "", kind: "request", subject: "", body: "", priority: "normal" });
        onCreated();
        toast.add({ title: "Ticket opened", type: "success" });
      }).catch((caught: unknown) => setError(getErrorMessage(caught)));
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <MemberChoice value={draft.memberId} onChange={(memberId) => setDraft({ ...draft, memberId })} />
        <Select label="Kind" value={draft.kind} options={KIND_LABEL} onChange={(kind) => setDraft({ ...draft, kind })} />
        <Field label="Subject" value={draft.subject} maxLength={80} onChange={(subject) => setDraft({ ...draft, subject })} />
        <Select label="Priority" value={draft.priority} options={PRIORITY_LABEL} onChange={(priority) => setDraft({ ...draft, priority })} />
      </div>
      <Area label="Details" value={draft.body} maxLength={1000} onChange={(body) => setDraft({ ...draft, body })} />
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit">Open ticket</Button>
    </form>
  );
}

function TicketDetail({ id, canManage }: { id: string; canManage: boolean }) {
  const client = useQueryClient();
  const ticket = useQuery({ queryKey: queryKeys.memberSupportTicket(id), queryFn: () => getSupportTicket(id) });
  function refresh() {
    void client.invalidateQueries({ queryKey: ["member-support", "tickets"] });
    void client.invalidateQueries({ queryKey: queryKeys.memberSupportTicket(id) });
  }
  return (
    <MemberQueryResult isLoading={ticket.isLoading} isError={ticket.isError} error={ticket.error} onRetry={() => void ticket.refetch()}>
      {ticket.data ? <TicketEditor ticket={ticket.data} canManage={canManage} onSaved={refresh} /> : null}
    </MemberQueryResult>
  );
}

function TicketEditor({ ticket, canManage, onSaved }: { ticket: SupportTicketDetail; canManage: boolean; onSaved: () => void }) {
  const closed = ticketClosed(ticket.status);
  const [status, setStatus] = useState(ticket.status === "in_progress" || ticket.status === "closed" ? ticket.status : "in_progress");
  const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
  const [resolution, setResolution] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-3 border-t border-border pt-4 text-sm">
      <div>
        <p className="font-medium">{ticket.subject}</p>
        <p className="mt-1 text-muted-foreground">{ticket.fullName} · {STATUS_LABEL[ticket.status]} · {PRIORITY_LABEL[ticket.priority]} · {formatDateTime(ticket.createdAt)}</p>
      </div>
      <p>{ticket.body}</p>
      {ticket.resolution ? <p>Resolution: {ticket.resolution}{ticket.resolvedAt ? ` · ${formatDateTime(ticket.resolvedAt)}` : ""}</p> : null}
      <ul>
        {ticket.notes.map((item) => (
          <li key={item.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <p>{item.body}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
          </li>
        ))}
      </ul>
      {canManage && !closed ? (
        <>
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            const body = ticketPatch(ticket, { status, priority });
            if ("error" in body) return setError(body.error ?? "Support values are not valid");
            setError(null);
            void updateSupportTicket(ticket.id, body).then(onSaved).catch((caught: unknown) => setError(getErrorMessage(caught)));
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Move to" value={status} options={{ in_progress: "In progress", closed: "Closed" }} onChange={(value) => setStatus(value === "closed" ? "closed" : "in_progress")} />
              <Select label="Priority" value={priority} options={PRIORITY_LABEL} onChange={(value) => setPriority(value as TicketPriority)} />
            </div>
            <Button type="submit">Save ticket</Button>
          </form>
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            const body = resolutionBody(resolution);
            if ("error" in body) return setError(body.error ?? "Support values are not valid");
            setError(null);
            void resolveSupportTicket(ticket.id, body.resolution).then(onSaved).catch((caught: unknown) => setError(getErrorMessage(caught)));
          }}>
            <Area label="Resolution" value={resolution} maxLength={500} onChange={setResolution} />
            <Button type="submit">Resolve</Button>
          </form>
          <form className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            const body = noteBody(note);
            if ("error" in body) return setError(body.error ?? "Support values are not valid");
            setError(null);
            void addSupportNote(ticket.id, body.body).then(() => { setNote(""); onSaved(); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
          }}>
            <Area label="Note" value={note} maxLength={500} onChange={setNote} />
            <Button type="submit">Add note</Button>
          </form>
        </>
      ) : null}
      {error ? <p className="text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <SupportSelect value={value} onChange={onChange}>
        {Object.entries(options).map(([key, name]) => <option key={key || "all"} value={key}>{name}</option>)}
      </SupportSelect>
    </div>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Area({ label, value, maxLength, onChange }: { label: string; value: string; maxLength: number; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Textarea value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
