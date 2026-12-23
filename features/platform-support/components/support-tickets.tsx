"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { chosenGym, SupportGymSelect, useSupportGyms } from "@/features/platform-support/components/support-gym-select";
import { assigneeId, noteBody, ticketCreate, ticketFilters, ticketPatch } from "@/features/platform-support/components/support-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { organizationPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { platformSupportKeys } from "@/features/platform-support/api/platform-support.keys";
import {
  addTicketNote,
  assignTicket,
  createTicket,
  updateTicket,
} from "@/features/platform-support/api/support.fetchers";
import { formatDateTime } from "@/lib/format";
import type { SupportTicket } from "@/features/platform-support/types/support";
import { useSupportTicket, useSupportTickets } from "@/features/platform-support/api/platform-support.hooks";

const PRIORITY_ITEMS = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];
const STATUS_ITEMS = [
  { value: "open", label: "Open" },
  { value: "waiting", label: "Waiting" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

export function SupportTickets() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const gyms = useSupportGyms(true);
  const [gymId, setGymId] = useState("all");
  const selectedGym = chosenGym(gyms, gymId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const filters = ticketFilters({ status, priority, gymId: selectedGym });
  const tickets = useSupportTickets(status, priority, selectedGym, filters);

  return (
    <section className="grid items-start gap-6 xl:grid-cols-2">
      <div className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Tickets</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <ChoiceSelect id="ticket-filter-status" label="Status" value={status} items={[{ value: "all", label: "All" }, { value: "assigned", label: "Assigned" }, ...STATUS_ITEMS]} onChange={setStatus} />
        <ChoiceSelect id="ticket-filter-priority" label="Priority" value={priority} items={[{ value: "all", label: "All" }, ...PRIORITY_ITEMS]} onChange={setPriority} />
        <SupportGymSelect id="ticket-filter-gym" label="Gym" value={selectedGym} items={gyms} onChange={setGymId} />
      </div>
      {tickets.isPending ? <LoadingBlock /> : null}
      {tickets.isError ? <ErrorBlock message={getErrorMessage(tickets.error)} onRetry={() => void tickets.refetch()} /> : null}
      {tickets.data && tickets.data.tickets.length === 0 ? <EmptyBlock title="No tickets." /> : null}
      <ul className="text-sm">
        {tickets.data?.tickets.map((ticket) => (
          <li key={ticket.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <button type="button" className="w-full text-left" onClick={() => setSelectedId(ticket.id)}>
              <span className={selectedId === ticket.id ? "font-semibold" : "font-medium"}>{ticket.subject}</span>
              <span className="mt-0.5 block text-muted-foreground">
                {ticket.gymName ?? "Unnamed gym"} · {ticket.priority} · {ticket.status} · {ticket.assigneeEmail ?? "Unassigned"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      </div>
      <div className="space-y-6">
      {selectedId ? <TicketDetail key={selectedId} id={selectedId} onChanged={() => queryClient.invalidateQueries({ queryKey: ["support", "tickets"] })} /> : null}
      <CreateTicket onCreated={(id) => { setSelectedId(id); void queryClient.invalidateQueries({ queryKey: ["support", "tickets"] }); }} />
      </div>
    </section>
  );
}

function TicketDetail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const ticket = useSupportTicket(id);
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      {ticket.isPending ? <LoadingBlock /> : null}
      {ticket.isError ? <ErrorBlock message={getErrorMessage(ticket.error)} onRetry={() => void ticket.refetch()} /> : null}
      {ticket.data ? <TicketEditor key={`${ticket.data.id}:${ticket.data.updatedAt}:${ticket.data.notes.length}`} ticket={ticket.data} onChanged={onChanged} /> : null}
    </div>
  );
}

function TicketEditor({ ticket, onChanged }: { ticket: SupportTicket; onChanged: () => void }) {
  const queryClient = useQueryClient();
  const [priority, setPriority] = useState<string>(ticket.priority);
  const [status, setStatus] = useState<string>(ticket.status === "assigned" ? "keep" : ticket.status);
  const [assignee, setAssignee] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function run(key: string, action: () => Promise<unknown>) {
    setPending(key);
    setMessage(null);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportTicket(ticket.id) });
      onChanged();
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium">{ticket.subject}</p>
      <p className="text-sm">
        <Link href={organizationPath(ticket.gymId)} className="underline-offset-4 hover:underline">{ticket.gymName ?? "Unnamed gym"}</Link>
        {" · "}{ticket.openerEmail} · {ticket.assigneeEmail ?? "Unassigned"}
      </p>
      <p className="text-sm">{ticket.body}</p>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const patch = ticketPatch(ticket, { priority, status });
          if ("error" in patch) {
            setMessage(patch.error);
            return;
          }
          void run("save", () => updateTicket(ticket.id, patch));
        }}
      >
        <ChoiceSelect id="ticket-priority" label="Priority" value={priority} items={PRIORITY_ITEMS} onChange={setPriority} />
        <ChoiceSelect id="ticket-status" label="Status" value={status} items={[{ value: "keep", label: ticket.status === "assigned" ? "Assigned" : "Keep status" }, ...STATUS_ITEMS]} onChange={setStatus} />
        <Button type="submit" className="sm:w-fit" disabled={pending !== null}>{pending === "save" ? "Saving" : "Save ticket"}</Button>
      </form>
      <form
        className="grid gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const body = assigneeId(assignee);
          if ("error" in body) {
            setMessage(body.error);
            return;
          }
          void run("assign", () => assignTicket(ticket.id, body.assigneeUserId));
        }}
      >
        <FormField id="ticket-assignee" label="Assignee user id" value={assignee} autoComplete="off" onChange={(event) => setAssignee(event.target.value)} />
        <p className="text-sm text-muted-foreground">The user must have support access or platform access. A gym owner or gym staff user cannot be assigned.</p>
        <Button type="submit" variant="outline" disabled={pending !== null}>Assign</Button>
      </form>
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Internal notes</h3>
        <p className="text-sm text-muted-foreground">These are internal notes, not a reply to the gym.</p>
        {ticket.notes.length === 0 ? <p className="text-sm text-muted-foreground">No internal notes.</p> : null}
        <ul className="text-sm">
          {ticket.notes.map((item) => (
            <li key={item.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">{item.body} · {item.authorEmail} · {formatDateTime(item.createdAt)}</li>
          ))}
        </ul>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = noteBody(note);
            if ("error" in body) {
              setMessage(body.error);
              return;
            }
            void run("note", async () => {
              await addTicketNote(ticket.id, body.body);
              setNote("");
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="ticket-note">Note</Label>
            <Textarea id="ticket-note" value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <Button type="submit" variant="outline" disabled={pending !== null}>Add internal note</Button>
        </form>
      </div>
    </div>
  );
}

function CreateTicket({ onCreated }: { onCreated: (id: string) => void }) {
  const gyms = useSupportGyms();
  const [gymId, setGymId] = useState("");
  const selectedGym = chosenGym(gyms, gymId);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState("normal");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-3 rounded-xl border border-border bg-card px-6 py-5 sm:grid-cols-2"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const request = ticketCreate({ gymId: selectedGym, subject, body, priority });
        if ("error" in request) {
          setMessage(request.error);
          return;
        }
        setPending(true);
        setMessage(null);
        void createTicket(request)
          .then((ticket) => {
            setSubject("");
            setBody("");
            toast.add({ title: "Ticket created", type: "success" });
            onCreated(ticket.id);
          })
          .catch((error: unknown) => setMessage(getErrorMessage(error)))
          .finally(() => setPending(false));
      }}
    >
      <h3 className="text-base font-semibold sm:col-span-2">New ticket</h3>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <SupportGymSelect id="ticket-gym" label="Gym" value={selectedGym} items={gyms} onChange={setGymId} />
      <FormField id="ticket-subject" label="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} />
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="ticket-body">Body</Label>
        <Textarea id="ticket-body" value={body} onChange={(event) => setBody(event.target.value)} />
      </div>
      <ChoiceSelect id="ticket-create-priority" label="Priority" value={priority} items={PRIORITY_ITEMS} onChange={setPriority} />
      <Button type="submit" disabled={pending || selectedGym === "none"}>{pending ? "Creating" : "Create ticket"}</Button>
    </form>
  );
}
