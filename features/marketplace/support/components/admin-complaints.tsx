"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { ComplaintClocks } from "@/features/marketplace/support/components/complaint-clocks";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { addAdminComplaintNote, updateAdminComplaintStatus } from "@/features/marketplace/support/api/support.fetchers";
import { supportKeys } from "@/features/marketplace/support/api/support.keys";
import { formatMarketplaceTime } from "@/features/marketplace/shared";
import {
  complaintCategoryLabel,
  complaintStatusLabel,
  nextComplaintStatuses,
} from "@/features/marketplace/support/lib/support";
import type { MarketplaceComplaint } from "@/features/marketplace/support/types/marketplace-support";
import { useAdminComplaints } from "@/features/marketplace/support/api/support.hooks";

export function AdminComplaints() {
  const complaints = useAdminComplaints();
  if (complaints.isPending) {
    return <LoadingBlock />;
  }
  if (complaints.isError) {
    return <ErrorBlock message={getErrorMessage(complaints.error)} onRetry={() => void complaints.refetch()} />;
  }
  if (!complaints.data || complaints.data.complaints.length === 0) {
    return <EmptyBlock title="No complaints." />;
  }
  return (
    <ul className="space-y-4">
      {complaints.data.complaints.map((complaint) => (
        <li key={complaint.id}>
          <AdminComplaintCard complaint={complaint} />
        </li>
      ))}
    </ul>
  );
}

function AdminComplaintCard({ complaint }: { complaint: MarketplaceComplaint }) {
  const queryClient = useQueryClient();
  const moves = nextComplaintStatuses(complaint.status);
  const [status, setStatus] = useState(moves[0] ?? "");
  const [resolution, setResolution] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [noting, setNoting] = useState(false);
  const selected = status || moves[0] || "";

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: supportKeys.adminComplaints });
  }

  return (
    <article className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">{complaint.ticketNumber}</h2>
        <p className="text-sm">{complaintStatusLabel(complaint.status)}</p>
      </div>
      <p className="text-sm">{complaintCategoryLabel(complaint.category)}</p>
      <p className="text-sm">{complaint.description}</p>
      <ComplaintClocks complaint={complaint} />
      <p className="text-sm text-muted-foreground">Gym {complaint.gymId} · {formatMarketplaceTime(complaint.createdAt)}</p>
      {complaint.escalated ? <p className="text-sm">Ignored for 7 days. This flag is not a message to the member.</p> : null}
      {complaint.status === "escalated" ? <p className="text-sm">Status is escalated. That is separate from the 7-day flag, and it is not a message to the member.</p> : null}
      {complaint.resolution ? <p className="text-sm">Resolution: {complaint.resolution}</p> : null}
      <div className="flex flex-wrap gap-2">
        {moves.length > 0 ? (
          <Button type="button" size="sm" onClick={() => { setMessage(null); setUpdating(true); }}>Update status</Button>
        ) : null}
        <Button type="button" variant="outline" size="sm" onClick={() => { setMessage(null); setNoting(true); }}>Add note</Button>
      </div>
      <Dialog open={updating} onOpenChange={setUpdating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update status</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (selected === "resolved" && resolution.trim().length < 1) {
                setMessage("Resolution notes are required");
                return;
              }
              setPending(true);
              setMessage(null);
              void updateAdminComplaintStatus(complaint.id, {
                status: selected,
                ...(selected === "resolved" ? { resolution: resolution.trim() } : {}),
              })
                .then(async () => {
                  setResolution("");
                  setUpdating(false);
                  toast.add({ title: "Complaint status updated.", type: "success" });
                  await refresh();
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            {message && updating ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
            <ChoiceSelect
              id={`complaint-status-${complaint.id}`}
              label="Next status"
              value={selected}
              items={moves.map((move) => ({ value: move, label: complaintStatusLabel(move) }))}
              onChange={setStatus}
            />
            {selected === "resolved" ? (
              <div className="space-y-2">
                <Label htmlFor={`complaint-resolution-${complaint.id}`}>Resolution</Label>
                <Textarea id={`complaint-resolution-${complaint.id}`} maxLength={2000} value={resolution} onChange={(event) => setResolution(event.target.value)} />
              </div>
            ) : null}
            <Button type="submit" disabled={pending}>{pending ? "Saving" : "Update status"}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={noting} onOpenChange={setNoting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add note</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const text = note.trim();
              if (text.length < 1 || text.length > 500) {
                setMessage("Enter a note of 1 to 500 characters.");
                return;
              }
              setPending(true);
              setMessage(null);
              void addAdminComplaintNote(complaint.id, text)
                .then(async () => {
                  setNote("");
                  setNoting(false);
                  toast.add({ title: "Note saved.", type: "success" });
                  await refresh();
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            {message && noting ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
            <Label htmlFor={`admin-note-${complaint.id}`}>Note</Label>
            <Textarea id={`admin-note-${complaint.id}`} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
            <Button type="submit" disabled={pending}>{pending ? "Saving" : "Add note"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </article>
  );
}
