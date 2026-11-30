"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { announcementBody, announcementPatch, notificationBody } from "@/components/owner/member-app-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import {
  createMemberAppAnnouncement,
  createMemberAppNotification,
  getMemberAppAnnouncements,
  getMemberAppNotifications,
  updateMemberAppAnnouncement,
} from "@/lib/api/member-app";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { MemberAppAnnouncement } from "@/types/member-app";

export function MemberAppAnnouncements() {
  const client = useQueryClient();
  const announcements = useQuery({ queryKey: queryKeys.memberAppAnnouncements, queryFn: getMemberAppAnnouncements, retry: false });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [published, setPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function refresh() {
    void client.invalidateQueries({ queryKey: queryKeys.memberAppAnnouncements });
  }

  return (
    <DashboardCard title="Announcements">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const payload = announcementBody({ title, body, published });
        if ("error" in payload) {
          setError(payload.error);
          return;
        }
        setError(null);
        void createMemberAppAnnouncement(payload).then(() => {
          setTitle("");
          setBody("");
          setPublished(false);
          refresh();
          toast.add({ title: "Announcement saved", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="space-y-2">
          <Label htmlFor="member-app-announcement-title">Title</Label>
          <Input id="member-app-announcement-title" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="member-app-announcement-body">Body</Label>
          <Textarea id="member-app-announcement-body" value={body} maxLength={500} onChange={(event) => setBody(event.target.value)} />
        </div>
        <Label className="flex items-center gap-2 font-normal">
          <Checkbox checked={published} onCheckedChange={(value) => setPublished(value === true)} />
          Published
        </Label>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Add announcement</Button>
      </form>
      <QueryResult isLoading={announcements.isLoading} isError={announcements.isError} error={announcements.error} onRetry={() => void announcements.refetch()}>
        <ul className="space-y-4">
          {announcements.data?.announcements.map((item) => <AnnouncementRow key={item.id} item={item} onSaved={refresh} />)}
        </ul>
      </QueryResult>
    </DashboardCard>
  );
}

function AnnouncementRow({ item, onSaved }: { item: MemberAppAnnouncement; onSaved: () => void }) {
  const [draft, setDraft] = useState({ title: item.title, body: item.body, published: item.published });
  const [error, setError] = useState<string | null>(null);

  return (
    <li className="space-y-2 rounded-lg border border-border px-3 py-3 text-sm">
      <p className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)} · {item.published ? "published" : "unpublished"}</p>
      <Input value={draft.title} maxLength={80} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      <Textarea value={draft.body} maxLength={500} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
      <Label className="flex items-center gap-2 font-normal">
        <Checkbox checked={draft.published} onCheckedChange={(value) => setDraft({ ...draft, published: value === true })} />
        Published
      </Label>
      {error ? <p className="text-destructive" role="alert">{error}</p> : null}
      <Button type="button" variant="outline" size="sm" onClick={() => {
        const payload = announcementPatch(item, draft);
        if ("error" in payload) {
          setError(payload.error);
          return;
        }
        setError(null);
        void updateMemberAppAnnouncement(item.id, payload).then(onSaved).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>Save</Button>
    </li>
  );
}

export function MemberAppNotifications() {
  const client = useQueryClient();
  const notifications = useQuery({ queryKey: queryKeys.memberAppNotifications, queryFn: getMemberAppNotifications, retry: false });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <DashboardCard title="Push notifications">
      <p className="text-sm text-muted-foreground">Stored only. Nothing is sent to a device, and sent stays false.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const payload = notificationBody({ title, body });
        if ("error" in payload) {
          setError(payload.error);
          return;
        }
        setError(null);
        void createMemberAppNotification(payload).then(() => {
          setTitle("");
          setBody("");
          void client.invalidateQueries({ queryKey: queryKeys.memberAppNotifications });
          toast.add({ title: "Notification recorded", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="space-y-2">
          <Label htmlFor="member-app-notification-title">Title</Label>
          <Input id="member-app-notification-title" value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="member-app-notification-body">Body</Label>
          <Input id="member-app-notification-body" value={body} maxLength={200} onChange={(event) => setBody(event.target.value)} />
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Record notification</Button>
      </form>
      <QueryResult isLoading={notifications.isLoading} isError={notifications.isError} error={notifications.error} onRetry={() => void notifications.refetch()}>
        <ul className="text-sm">
          {notifications.data?.notifications.map((item) => (
            <li key={item.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              <p className="font-medium">{item.title}</p>
              <p className="text-muted-foreground">{item.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(item.createdAt)} · Recorded · Not sent</p>
            </li>
          ))}
        </ul>
      </QueryResult>
    </DashboardCard>
  );
}
