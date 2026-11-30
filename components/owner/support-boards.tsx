"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { announcementCreate, announcementPatch, feedbackBody, trainerMessageBody } from "@/components/owner/support-form";
import { MemberChoice, SupportSelect } from "@/components/owner/support-members";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage } from "@/lib/api/client";
import {
  createSupportAnnouncement,
  createSupportFeedback,
  createTrainerMessage,
  getSupportAnnouncements,
  getSupportFeedback,
  getTrainerMessages,
  reviewSupportFeedback,
  updateSupportAnnouncement,
} from "@/lib/api/member-support";
import { queryKeys } from "@/lib/api/query-keys";
import { getTrainers } from "@/lib/api/staff";
import { formatDateTime } from "@/lib/format";
import type { SupportAnnouncement } from "@/types/member-support";

export function SupportFeedbackList({ canView, canCreate, canManage }: { canView: boolean; canCreate: boolean; canManage: boolean }) {
  const client = useQueryClient();
  const feedback = useQuery({ queryKey: queryKeys.memberSupportFeedback, queryFn: getSupportFeedback, enabled: canView, retry: false });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Feedback">
      <p className="text-sm text-muted-foreground">This is separate from workout trainer feedback.</p>
      {canCreate ? <FeedbackForm onCreated={() => void client.invalidateQueries({ queryKey: queryKeys.memberSupportFeedback })} /> : null}
      {canView ? (
        <QueryResult isLoading={feedback.isLoading} isError={feedback.isError} error={feedback.error} onRetry={() => void feedback.refetch()}>
          <ul className="text-sm">
            {feedback.data?.feedback.map((row) => (
              <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
                <p className="font-medium">{row.fullName}</p>
                <p className="text-muted-foreground">{row.rating}/5 · {row.status === "new" ? "New" : "Reviewed"}</p>
                <p>{row.body}</p>
                {canManage && row.status === "new" ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => {
                    setError(null);
                    void reviewSupportFeedback(row.id).then(() => void client.invalidateQueries({ queryKey: queryKeys.memberSupportFeedback })).catch((caught: unknown) => setError(getErrorMessage(caught)));
                  }}>Mark reviewed</Button>
                ) : null}
              </li>
            ))}
          </ul>
        </QueryResult>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </DashboardCard>
  );
}

function FeedbackForm({ onCreated }: { onCreated: () => void }) {
  const [draft, setDraft] = useState({ memberId: "", rating: "5", body: "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      const body = feedbackBody(draft);
      if ("error" in body) return setError(body.error ?? "Support values are not valid");
      setError(null);
      void createSupportFeedback(body).then(() => { setDraft({ memberId: "", rating: "5", body: "" }); onCreated(); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <MemberChoice value={draft.memberId} onChange={(memberId) => setDraft({ ...draft, memberId })} />
        <div className="space-y-2">
          <Label>Rating</Label>
          <Input value={draft.rating} onChange={(event) => setDraft({ ...draft, rating: event.target.value })} />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Feedback</Label>
        <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
      </div>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="submit">Add feedback</Button>
    </form>
  );
}

export function TrainerNotes({ canView, canManage }: { canView: boolean; canManage: boolean }) {
  const client = useQueryClient();
  const { can } = usePermissions();
  const messages = useQuery({ queryKey: queryKeys.memberSupportMessages, queryFn: getTrainerMessages, enabled: canView, retry: false });
  const trainers = useQuery({ queryKey: queryKeys.staffTrainers, queryFn: getTrainers, enabled: canManage && can(PERMISSIONS.MANAGE_STAFF), retry: false });
  const [staffId, setStaffId] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Trainer notes">
      <p className="text-sm text-muted-foreground">Stored only. delivery stays recorded and sent stays false.</p>
      {canView ? (
        <QueryResult isLoading={messages.isLoading} isError={messages.isError} error={messages.error} onRetry={() => void messages.refetch()}>
          <ul className="text-sm">
            {messages.data?.messages.map((message) => (
              <li key={message.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                <p className="font-medium">{message.fullName}</p>
                <p className="text-muted-foreground">{message.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(message.createdAt)} · Recorded · Not sent</p>
              </li>
            ))}
          </ul>
        </QueryResult>
      ) : null}
      {canManage ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          const payload = trainerMessageBody({ staffId, body });
          if ("error" in payload) return setError(payload.error ?? "Support values are not valid");
          setError(null);
          void createTrainerMessage(payload).then(() => {
            setBody("");
            void client.invalidateQueries({ queryKey: queryKeys.memberSupportMessages });
            toast.add({ title: "Note recorded", type: "success" });
          }).catch((caught: unknown) => setError(getErrorMessage(caught)));
        }}>
          {can(PERMISSIONS.MANAGE_STAFF) ? (
            <div className="space-y-2">
              <Label>Trainer</Label>
              <SupportSelect value={staffId} onChange={setStaffId}>
                <option value="">Choose</option>
                {trainers.data?.staff.filter((person) => !person.disabled).map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
              </SupportSelect>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Trainer id</Label>
              <Input value={staffId} onChange={(event) => setStaffId(event.target.value)} />
            </div>
          )}
          <div className="space-y-2">
            <Label>Note</Label>
            <Textarea value={body} maxLength={500} onChange={(event) => setBody(event.target.value)} />
          </div>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <Button type="submit">Record note</Button>
        </form>
      ) : null}
    </DashboardCard>
  );
}

export function SupportAnnouncements({ canView, canCreate, canManage }: { canView: boolean; canCreate: boolean; canManage: boolean }) {
  const client = useQueryClient();
  const notices = useQuery({ queryKey: queryKeys.memberSupportAnnouncements, queryFn: getSupportAnnouncements, enabled: canView, retry: false });
  const [draft, setDraft] = useState({ title: "", body: "", published: false });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Announcements">
      <p className="text-sm text-muted-foreground">These are gym announcements. Publishing does not send a notification.</p>
      {canCreate ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          const body = announcementCreate(draft);
          if ("error" in body) return setError(body.error ?? "Support values are not valid");
          setError(null);
          void createSupportAnnouncement(body).then(() => {
            setDraft({ title: "", body: "", published: false });
            void client.invalidateQueries({ queryKey: queryKeys.memberSupportAnnouncements });
          }).catch((caught: unknown) => setError(getErrorMessage(caught)));
        }}>
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={draft.title} maxLength={80} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Body</Label>
            <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
          </div>
          <Label className="flex items-center gap-2 font-normal"><Checkbox checked={draft.published} onCheckedChange={(value) => setDraft({ ...draft, published: value === true })} />Published</Label>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <Button type="submit">Add announcement</Button>
        </form>
      ) : null}
      {canView ? (
        <QueryResult isLoading={notices.isLoading} isError={notices.isError} error={notices.error} onRetry={() => void notices.refetch()}>
          <ul>{notices.data?.announcements.map((item) => <NoticeRow key={item.id} item={item} canManage={canManage} />)}</ul>
        </QueryResult>
      ) : null}
    </DashboardCard>
  );
}

function NoticeRow({ item, canManage }: { item: SupportAnnouncement; canManage: boolean }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState({ title: item.title, body: item.body, published: item.published });
  const [error, setError] = useState<string | null>(null);
  if (!canManage) {
    return (
      <li className="border-t border-border py-3 text-sm first:border-t-0 first:pt-0">
        <p className="font-medium">{item.title}</p>
        <p className="text-muted-foreground">{item.body}</p>
        <p className="mt-1 text-xs text-muted-foreground">{item.published ? "Published" : "Unpublished"} · {formatDateTime(item.createdAt)}</p>
      </li>
    );
  }
  return (
    <li className="space-y-2 border-t border-border py-3 text-sm first:border-t-0 first:pt-0">
      <Input value={draft.title} maxLength={80} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
      <Label className="flex items-center gap-2 font-normal"><Checkbox checked={draft.published} onCheckedChange={(value) => setDraft({ ...draft, published: value === true })} />Published</Label>
      {error ? <p className="text-destructive" role="alert">{error}</p> : null}
      <Button type="button" variant="outline" size="sm" onClick={() => {
        const body = announcementPatch(item, draft);
        if ("error" in body) return setError(body.error ?? "Support values are not valid");
        setError(null);
        void updateSupportAnnouncement(item.id, body).then(() => void client.invalidateQueries({ queryKey: queryKeys.memberSupportAnnouncements })).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>Save</Button>
    </li>
  );
}
