"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { ComplaintClocks } from "@/components/marketplace/complaint-clocks";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage } from "@/lib/api/client";
import { getGymMarketplaceReservations } from "@/lib/api/marketplace";
import { addComplaintNote, createComplaint, getComplaints, uploadComplaintImage } from "@/lib/api/marketplace-support";
import { collectMemberPages } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import { reservingMembers } from "@/lib/marketplace/reservation-flow";
import {
  COMPLAINT_CATEGORIES,
  complaintCategoryLabel,
  complaintStatusLabel,
  readSupportImageError,
} from "@/lib/marketplace/support";
import type { MarketplaceComplaint } from "@/types/marketplace-support";

export function Complaints() {
  const complaints = useQuery({ queryKey: queryKeys.marketplaceComplaints, queryFn: getComplaints });
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">A complaint does not change a reservation or send a message. Status is changed by the platform team.</p>
      <NewComplaint />
      {complaints.isPending ? <LoadingBlock /> : null}
      {complaints.isError ? <ErrorBlock message={getErrorMessage(complaints.error)} onRetry={() => void complaints.refetch()} /> : null}
      {complaints.data && complaints.data.complaints.length === 0 ? <EmptyBlock title="No complaints." /> : null}
      <ul className="space-y-4">
        {complaints.data?.complaints.map((complaint) => (
          <li key={complaint.id}>
            <ComplaintCard complaint={complaint} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewComplaint() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>New complaint</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>New complaint</DialogTitle>
          </DialogHeader>
          {open ? <ComplaintForm onCreated={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ComplaintForm({ onCreated }: { onCreated: () => void }) {
  const queryClient = useQueryClient();
  const members = useQuery({ queryKey: queryKeys.reservationMembers, queryFn: () => collectMemberPages() });
  const reservations = useQuery({ queryKey: queryKeys.gymMarketplaceReservations, queryFn: getGymMarketplaceReservations });
  const [memberId, setMemberId] = useState("");
  const [reservationId, setReservationId] = useState("");
  const [category, setCategory] = useState("refund_not_received");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const choices = reservingMembers(members.data?.members ?? []).map((member) => ({ value: member.id, label: member.fullName }));

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const text = description.trim();
        if (memberId.length === 0 || text.length < 1 || text.length > 2000) {
          setMessage("Choose a member and enter a description of 1 to 2000 characters.");
          return;
        }
        setPending(true);
        setMessage(null);
        void createComplaint({
          memberId,
          category,
          description: text,
          ...(reservationId.length > 0 ? { reservationId } : {}),
        })
          .then(async (created) => {
            toast.add({ title: `Complaint ${created.ticketNumber} recorded.`, type: "success" });
            setDescription("");
            setReservationId("");
            onCreated();
            await queryClient.invalidateQueries({ queryKey: queryKeys.marketplaceComplaints });
          })
          .catch((error: unknown) => setMessage(getErrorMessage(error)))
          .finally(() => setPending(false));
      }}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {members.isError ? <ErrorBlock message={getErrorMessage(members.error)} onRetry={() => void members.refetch()} /> : null}
      <ChoiceSelect id="complaint-member" label="Member" value={memberId} items={choices} placeholder="Choose a member" onChange={setMemberId} />
      <ChoiceSelect
        id="complaint-reservation"
        label="Reservation (optional)"
        value={reservationId.length > 0 ? reservationId : "none"}
        items={[{ value: "none", label: "No reservation" }, ...(reservations.data?.reservations ?? []).map((reservation) => ({ value: reservation.id, label: reservation.reservationNumber ?? reservation.id }))]}
        onChange={(value) => setReservationId(value === "none" ? "" : value)}
      />
      <ChoiceSelect id="complaint-category" label="Category" value={category} items={COMPLAINT_CATEGORIES} onChange={setCategory} />
      <div className="space-y-2">
        <Label htmlFor="complaint-description">Description</Label>
        <Textarea id="complaint-description" maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} />
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Saving" : "Record complaint"}</Button>
    </form>
  );
}

function ComplaintCard({ complaint }: { complaint: MarketplaceComplaint }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [noting, setNoting] = useState(false);
  const [imaging, setImaging] = useState(false);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.marketplaceComplaints });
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
      <p className="text-sm text-muted-foreground">{formatMarketplaceTime(complaint.createdAt)}</p>
      {complaint.escalated ? <p className="text-sm">Ignored for 7 days. This is not a message to the member.</p> : null}
      {complaint.status === "escalated" ? <p className="text-sm">The platform marked this escalated. This is not a message to the member.</p> : null}
      {complaint.resolution ? <p className="text-sm">Resolution: {complaint.resolution}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => { setMessage(null); setNoting(true); }}>Add note</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => { setMessage(null); setImaging(true); }}>Add image</Button>
      </div>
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
              void addComplaintNote(complaint.id, text)
                .then(async () => {
                  setNote("");
                  setNoting(false);
                  toast.add({ title: "Note saved. It cannot be edited.", type: "success" });
                  await refresh();
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            {message && noting ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
            <Label htmlFor={`complaint-note-${complaint.id}`}>Note</Label>
            <Textarea id={`complaint-note-${complaint.id}`} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
            <Button type="submit" disabled={pending}>{pending ? "Saving" : "Add note"}</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={imaging} onOpenChange={setImaging}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add image</DialogTitle>
          </DialogHeader>
          {message && imaging ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <p className="text-sm text-muted-foreground">Up to 3 JPG, PNG, or WebP images, 5 MB each. A fourth image is rejected and the complaint stays.</p>
          <input
            aria-label={`Add image for ${complaint.ticketNumber}`}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="block text-sm"
            disabled={pending}
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (!picked) {
                return;
              }
              void optimizeImage(picked, "photo").then(async (file) => {
                const problem = await readSupportImageError(file);
                if (problem) {
                  setMessage(problem);
                  return;
                }
                setPending(true);
                setMessage(null);
                void uploadComplaintImage(complaint.id, file)
                  .then(async () => {
                    setImaging(false);
                    toast.add({ title: "Image saved. It cannot be deleted.", type: "success" });
                    await refresh();
                  })
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setPending(false));
              });
            }}
          />
        </DialogContent>
      </Dialog>
    </article>
  );
}

