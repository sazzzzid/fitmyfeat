"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { memberImageUrl } from "@/components/owner/member-image";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ROUTES, memberPath } from "@/constants/routes";
import { getErrorMessage } from "@/lib/api/client";
import { approveJoinRequest, getJoinRequests, rejectJoinRequest } from "@/lib/api/gym-join";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import { contactUsedBy, joinQueryRetry, rejectJoinBody } from "@/lib/gym-join";
import type { JoinRequestStatus, GymJoinRequest } from "@/types/gym-join";
import type { Member } from "@/types/member";

const TABS: { value: JoinRequestStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

export function JoinRequests({
  status,
  onStatus,
  canCreate,
  canManage,
}: {
  status: JoinRequestStatus;
  onStatus: (status: JoinRequestStatus) => void;
  canCreate: boolean;
  canManage: boolean;
}) {
  const { cursor, setCursor } = useListCursor();
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: queryKeys.joinRequests(status, cursor),
    queryFn: () => getJoinRequests(status, cursor),
    retry: joinQueryRetry,
  });
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [rowMessage, setRowMessage] = useState<{ id: string; text: string } | null>(null);
  const [approved, setApproved] = useState<Member | null>(null);
  const [rejecting, setRejecting] = useState<GymJoinRequest | null>(null);
  const [confirming, setConfirming] = useState<GymJoinRequest | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymJoin });
  }

  async function approve(request: GymJoinRequest) {
    if (pendingId) {
      return;
    }
    setPendingId(request.id);
    setRowMessage(null);
    try {
      const member = await approveJoinRequest(request.id);
      setApproved(member);
      setConfirming(null);
      toast.add({ title: "Request approved", type: "success" });
      await queryClient.invalidateQueries({ queryKey: queryKeys.members });
      await refresh();
    } catch (error) {
      const message = getErrorMessage(error);
      setConfirming(null);
      setRowMessage({ id: request.id, text: approveMessage(message) });
      if (message === "Join request is already decided" || message === "Join request was not found") {
        await refresh();
      }
    } finally {
      setPendingId(null);
    }
  }

  if (list.isPending) {
    return (
      <section className="space-y-4">
        <RequestTabs status={status} onStatus={onStatus} />
        <LoadingBlock />
      </section>
    );
  }
  if (list.isError && isMemberGymBlocked(list.error)) {
    return <MemberGymBlocked message="Member management requires an active gym" />;
  }
  if (list.isError) {
    return <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} />;
  }
  if (!list.data) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Requests</h2>
        <RequestTabs status={status} onStatus={onStatus} />
      </div>
      {approved && approved.membership === null ? (
        <div className="space-y-2 rounded-xl border border-border bg-card px-5 py-4">
          <p className="text-sm">{approved.fullName} is a member and still has no plan.</p>
          <p className="flex flex-wrap gap-4 text-sm">
            <Link href={ROUTES.ownerMembers} className="text-primary-strong underline-offset-4 hover:underline">
              Assign a plan
            </Link>
            <Link href={memberPath(approved.id)} className="text-primary-strong underline-offset-4 hover:underline">
              View member
            </Link>
          </p>
        </div>
      ) : null}
      {list.data.requests.length === 0 ? <EmptyBlock title={emptyCopy(status)} /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Photo</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Date</TableHead>
              {status === "pending" && (canCreate || canManage) ? <TableHead className="text-right">Actions</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.data.requests.map((request) => {
              const src = memberImageUrl(request.imageValue);
              const note = rowMessage?.id === request.id ? rowMessage.text : null;
              return (
                <TableRow key={request.id}>
                  <TableCell>
                    {src ? (
                      // The photo is served by the API from imageValue. There is no image endpoint.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt={`Photo of ${request.fullName}`} width={40} height={40} className="size-10 rounded-md object-cover" />
                    ) : (
                      <span className="block size-10 rounded-md bg-muted" />
                    )}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <p className="font-medium">{request.fullName}</p>
                    {request.reason ? <p className="text-xs text-muted-foreground">{request.reason}</p> : null}
                    {note ? <p className="mt-1 text-xs text-destructive">{note}</p> : null}
                    {note?.startsWith("Contact is already used by ") ? (
                      <Link href={ROUTES.ownerMembers} className="text-xs text-primary-strong underline-offset-4 hover:underline">
                        Open members
                      </Link>
                    ) : null}
                  </TableCell>
                  <TableCell>{request.contact}</TableCell>
                  <TableCell>{formatDateTime(request.decidedAt ?? request.createdAt)}</TableCell>
                  {status === "pending" && (canCreate || canManage) ? (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {canCreate ? (
                          <Button type="button" className="h-9" disabled={pendingId === request.id} onClick={() => setConfirming(request)}>
                            Approve
                          </Button>
                        ) : null}
                        {canManage ? (
                          <Button type="button" variant="outline" className="h-9" disabled={pendingId === request.id} onClick={() => setRejecting(request)}>
                            Reject
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <PageControls
        cursor={cursor}
        nextCursor={list.data.nextCursor}
        onFirst={() => setCursor(null)}
        onNext={() => setCursor(list.data?.nextCursor ?? null)}
      />
      <Dialog open={confirming !== null} onOpenChange={(open) => { if (!open) setConfirming(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve {confirming?.fullName ?? "this request"}</DialogTitle>
            <DialogDescription>This adds a member and does not assign a plan. It cannot be sent again.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(null)} disabled={pendingId !== null}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pendingId !== null || confirming === null}
              onClick={() => {
                if (confirming) {
                  void approve(confirming);
                }
              }}
            >
              {pendingId ? "Approving" : "Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <RejectDialog
        request={rejecting}
        pending={pendingId !== null}
        onOpenChange={(open) => { if (!open) setRejecting(null); }}
        onReject={async (reason) => {
          if (!rejecting || pendingId) {
            return;
          }
          setPendingId(rejecting.id);
          setRowMessage(null);
          try {
            await rejectJoinRequest(rejecting.id, reason);
            setRejecting(null);
            toast.add({ title: "Request rejected", type: "success" });
            await refresh();
          } catch (error) {
            const message = getErrorMessage(error);
            if (message === "Join request is already decided" || message === "Join request was not found") {
              setRejecting(null);
              setRowMessage({ id: rejecting.id, text: message });
              await refresh();
              return;
            }
            throw error;
          } finally {
            setPendingId(null);
          }
        }}
      />
    </section>
  );
}

function RequestTabs({ status, onStatus }: { status: JoinRequestStatus; onStatus: (status: JoinRequestStatus) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Request status">
      {TABS.map((tab) => (
        <Button
          key={tab.value}
          type="button"
          variant={status === tab.value ? "default" : "outline"}
          aria-pressed={status === tab.value}
          onClick={() => onStatus(tab.value)}
        >
          {tab.label}
        </Button>
      ))}
    </div>
  );
}

function RejectDialog({
  request,
  pending,
  onOpenChange,
  onReject,
}: {
  request: GymJoinRequest | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onReject: (reason?: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) {
          setReason("");
          setError(null);
        }
        onOpenChange(open);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject {request?.fullName ?? "this request"}</DialogTitle>
          <DialogDescription>This does not create a member and does not delete the request. A reason is optional.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const body = rejectJoinBody(reason);
            if ("error" in body) {
              setError(body.error);
              return;
            }
            setError(null);
            void onReject(body.reason).catch((caught: unknown) => setError(getErrorMessage(caught)));
          }}
        >
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <div className="space-y-2">
            <Label htmlFor="join-reject-reason">Reason</Label>
            <Textarea id="join-reject-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Rejecting" : "Reject"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function approveMessage(message: string): string {
  const name = contactUsedBy(message);
  if (name) {
    return `Contact is already used by ${name}. This request stays pending.`;
  }
  if (message === "Member limit reached") {
    return "Member limit reached. This request stays pending.";
  }
  return message;
}

function emptyCopy(status: JoinRequestStatus): string {
  if (status === "approved") {
    return "No approved requests.";
  }
  if (status === "rejected") {
    return "No rejected requests.";
  }
  return "No join requests are waiting.";
}
