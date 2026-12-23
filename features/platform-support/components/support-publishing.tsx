"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { contentBody, releaseBody } from "@/features/platform-support/components/support-form";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { platformSupportKeys } from "@/features/platform-support/api/platform-support.keys";
import {
  createAnnouncement,
  createNotification,
  createReleaseNote,
  publishAnnouncement,
  publishReleaseNote,
} from "@/features/platform-support/api/support.fetchers";
import { formatDateTime } from "@/lib/format";
import { useSupportAnnouncements, useSupportNotifications, useSupportReleaseNotes } from "@/features/platform-support/api/platform-support.hooks";

export function SupportPublishing() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Announcements />
      <Notifications />
      <ReleaseNotes />
    </div>
  );
}

function Announcements() {
  const queryClient = useQueryClient();
  const list = useSupportAnnouncements();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5">
      <h2 className="text-base font-semibold">Announcements</h2>
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {list.data && list.data.announcements.length === 0 ? <EmptyBlock title="No announcements." /> : null}
      <ul className="text-sm">
        {list.data?.announcements.map((row) => (
          <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
            <p className="font-medium">{row.title} · {row.status}</p>
            <p>{row.body}</p>
            <p className="text-muted-foreground">
              {row.actorEmail} · {formatDateTime(row.createdAt)}
              {row.publishedAt ? ` · published ${formatDateTime(row.publishedAt)}` : ""}
            </p>
            {row.status === "draft" ? (
              <Button
                type="button"
                variant="outline"
                className="mt-2"
                disabled={pending !== null}
                onClick={() => {
                  setPending(row.id);
                  setMessage(null);
                  void publishAnnouncement(row.id)
                    .then(() => queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportAnnouncements }))
                    .catch((error: unknown) => setMessage(getErrorMessage(error)))
                    .finally(() => setPending(null));
                }}
              >
                Publish
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      <ContentForm
        idPrefix="announcement"
        pending={pending === "create"}
        onSubmit={async (values) => {
          const body = contentBody(values, 2000);
          if ("error" in body) {
            setMessage(body.error);
            return false;
          }
          setPending("create");
          setMessage(null);
          try {
            await createAnnouncement(body);
            toast.add({ title: "Announcement saved as a draft", type: "success" });
            await queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportAnnouncements });
            return true;
          } catch (error) {
            setMessage(getErrorMessage(error));
            return false;
          } finally {
            setPending(null);
          }
        }}
      />
    </section>
  );
}

function Notifications() {
  const queryClient = useQueryClient();
  const list = useSupportNotifications();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5 lg:col-span-2">
      <h2 className="text-base font-semibold">Notifications</h2>
      <p className="text-sm text-muted-foreground">Recording a notification does not email or text anyone.</p>
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {list.data && list.data.notifications.length === 0 ? <EmptyBlock title="No notifications." /> : null}
      <ul className="text-sm">
        {list.data?.notifications.map((row) => (
          <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
            <p className="font-medium">{row.title}</p>
            <p>{row.body}</p>
            <p className="text-muted-foreground">
              {row.delivery} · {row.sent ? "Sent" : "Recorded · Not sent"} · {row.actorEmail} · {formatDateTime(row.createdAt)}
            </p>
          </li>
        ))}
      </ul>
      <ContentForm
        idPrefix="notification"
        submitLabel="Record notification"
        pending={pending}
        onSubmit={async (values) => {
          const body = contentBody(values, 2000);
          if ("error" in body) {
            setMessage(body.error);
            return false;
          }
          setPending(true);
          setMessage(null);
          try {
            await createNotification(body);
            toast.add({ title: "Notification recorded", type: "success" });
            await queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportNotifications });
            return true;
          } catch (error) {
            setMessage(getErrorMessage(error));
            return false;
          } finally {
            setPending(false);
          }
        }}
      />
    </section>
  );
}

function ReleaseNotes() {
  const queryClient = useQueryClient();
  const list = useSupportReleaseNotes();
  const [version, setVersion] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-5 lg:col-span-2">
      <h2 className="text-base font-semibold">Release notes</h2>
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {list.data && list.data.releaseNotes.length === 0 ? <EmptyBlock title="No release notes." /> : null}
      <ul className="text-sm">
        {list.data?.releaseNotes.map((row) => (
          <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
            <p className="font-medium">{row.version} · {row.title} · {row.status}</p>
            <p>{row.body}</p>
            <p className="text-muted-foreground">
              {row.actorEmail} · {formatDateTime(row.createdAt)}
              {row.publishedAt ? ` · published ${formatDateTime(row.publishedAt)}` : ""}
            </p>
            {row.status === "draft" ? (
              <Button type="button" variant="outline" className="mt-2" disabled={pending !== null} onClick={() => {
                setPending(row.id);
                setMessage(null);
                void publishReleaseNote(row.id)
                  .then(() => queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportReleases }))
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setPending(null));
              }}>
                Publish
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      <form
        className="grid gap-3 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const request = releaseBody({ version, title, body });
          if ("error" in request) {
            setMessage(request.error);
            return;
          }
          setPending("create");
          setMessage(null);
          void createReleaseNote(request)
            .then(async () => {
              setVersion("");
              setTitle("");
              setBody("");
              toast.add({ title: "Release note saved as a draft", type: "success" });
              await queryClient.invalidateQueries({ queryKey: platformSupportKeys.supportReleases });
            })
            .catch((error: unknown) => setMessage(getErrorMessage(error)))
            .finally(() => setPending(null));
        }}
      >
        <FormField id="release-version" label="Version" value={version} onChange={(event) => setVersion(event.target.value)} />
        <FormField id="release-title" label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="release-body">Body</Label>
          <Textarea id="release-body" value={body} onChange={(event) => setBody(event.target.value)} />
        </div>
        <Button type="submit" disabled={pending !== null}>{pending === "create" ? "Saving" : "Save draft"}</Button>
      </form>
    </section>
  );
}

function ContentForm({
  idPrefix,
  submitLabel = "Save draft",
  pending,
  onSubmit,
}: {
  idPrefix: string;
  submitLabel?: string;
  pending: boolean;
  onSubmit: (values: { title: string; body: string }) => Promise<boolean>;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  return (
    <form
      className="grid max-w-2xl gap-3"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit({ title, body }).then((saved) => {
          if (saved) {
            setTitle("");
            setBody("");
          }
        });
      }}
    >
      <FormField id={`${idPrefix}-title`} label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-body`}>Body</Label>
        <Textarea id={`${idPrefix}-body`} value={body} onChange={(event) => setBody(event.target.value)} />
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Saving" : submitLabel}</Button>
    </form>
  );
}
