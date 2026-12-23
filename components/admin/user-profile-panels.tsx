"use client";

import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  accessActions,
  accessNeedsConfirm,
  canAssignOrganization,
  isOrganizationId,
  loginResultLabel,
  profileValueMessage,
  userHistoryDetail,
  userHistoryLabel,
} from "@/components/admin/owner-admin";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock } from "@/components/layout/page-states";
import { DashboardCard } from "@/components/layout/dashboard-card";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import {
  assignUserOrganization,
  changeUserAccess,
  getUserHistory,
  getUserLogins,
  getUserSessions,
  resetUserAccess,
  revokeAllUserSessions,
  revokeUserSession,
  updateUserProfile,
} from "@/lib/api/users";
import { formatDateTime } from "@/lib/format";
import type { UserAccessAction, UserProfile } from "@/types/user";

function saveUser(queryClient: ReturnType<typeof useQueryClient>, profile: UserProfile) {
  queryClient.setQueryData(queryKeys.userProfile(profile.id), profile);
  void queryClient.invalidateQueries({ queryKey: queryKeys.users });
}

const ACCESS_LABELS: Record<UserAccessAction, string> = {
  activate: "Activate",
  deactivate: "Deactivate",
  lock: "Lock",
  unlock: "Unlock",
};

const CONFIRM: Partial<Record<UserAccessAction, string>> = {
  deactivate: "Deactivate this account? They cannot sign in, and open sessions are revoked.",
  lock: "Lock this account? They cannot sign in, and open sessions are revoked.",
};

export function UserEditDialog({
  profile,
  open,
  onOpenChange,
}: {
  profile: UserProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [contact, setContact] = useState(profile.contact ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit owner</DialogTitle>
          <DialogDescription>Email and role stay unchanged.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const clientMessage = profileValueMessage(displayName, contact);
            if (clientMessage) {
              setMessage(clientMessage);
              return;
            }
            setPending(true);
            setMessage(null);
            void updateUserProfile(profile.id, { displayName, contact })
              .then((saved) => {
                saveUser(queryClient, saved);
                toast.add({ title: "Owner saved", type: "success" });
                onOpenChange(false);
              })
              .catch((error: unknown) => {
                setMessage(getErrorMessage(error));
                setPending(false);
              });
          }}
        >
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <FormField id="display-name" label="Display name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
          <FormField id="contact" label="Contact" value={contact} onChange={(event) => setContact(event.target.value)} />
          <Button type="submit" disabled={pending}>{pending ? "Saving" : "Save"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UserAccessControls({ profile, currentUserId }: { profile: UserProfile; currentUserId: string }) {
  const queryClient = useQueryClient();
  const actions = accessActions(profile, currentUserId);
  const [confirming, setConfirming] = useState<UserAccessAction | null>(null);
  const [pending, setPending] = useState<UserAccessAction | "reset" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: UserAccessAction) {
    setPending(action);
    setMessage(null);
    try {
      const saved = await changeUserAccess(profile.id, action);
      saveUser(queryClient, saved);
      toast.add({ title: `${ACCESS_LABELS[action]} complete`, type: "success" });
      setConfirming(null);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action}
            type="button"
            variant={action === "deactivate" || action === "lock" ? "destructive" : "outline"}
            disabled={pending !== null}
            onClick={() => {
              if (accessNeedsConfirm(action)) {
                setMessage(null);
                setConfirming(action);
                return;
              }
              void run(action);
            }}
          >
            {pending === action ? "Working" : ACCESS_LABELS[action]}
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={pending !== null}
          onClick={() => {
            setPending("reset");
            setMessage(null);
            void resetUserAccess(profile.id)
              .then((result) => {
                toast.add({ title: result.message, type: "success" });
                void queryClient.invalidateQueries({ queryKey: queryKeys.userProfile(profile.id) });
                void queryClient.invalidateQueries({ queryKey: queryKeys.userSessions(profile.id) });
                void queryClient.invalidateQueries({ queryKey: queryKeys.userHistory(profile.id) });
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(null));
          }}
        >
          {pending === "reset" ? "Sending" : "Send reset link"}
        </Button>
      </div>
      {message && !confirming ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <AlertDialog open={confirming !== null} onOpenChange={(open) => { if (!open) setConfirming(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirming ? ACCESS_LABELS[confirming] : "Confirm"}</AlertDialogTitle>
            <AlertDialogDescription>{confirming ? CONFIRM[confirming] : ""}</AlertDialogDescription>
          </AlertDialogHeader>
          {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending !== null}>Cancel</AlertDialogCancel>
            <Button type="button" disabled={pending !== null || confirming === null} onClick={() => { if (confirming) void run(confirming); }}>
              {pending ? "Working" : "Confirm"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function OrganizationAssignForm({ profile }: { profile: UserProfile }) {
  const queryClient = useQueryClient();
  const [organizationId, setOrganizationId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  if (!canAssignOrganization(profile)) {
    return null;
  }
  return (
    <form
      className="max-w-md space-y-3"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!isOrganizationId(organizationId)) {
          setMessage("Enter the organization id.");
          return;
        }
        setPending(true);
        setMessage(null);
        void assignUserOrganization(profile.id, organizationId)
          .then((saved) => {
            saveUser(queryClient, saved);
            toast.add({ title: "Organization assigned", type: "success" });
          })
          .catch((error: unknown) => {
            setMessage(getErrorMessage(error));
            setPending(false);
          });
      }}
    >
      <p className="text-sm text-muted-foreground">
        Move an existing organization that is not archived onto this owner. The previous owner no longer has it.
      </p>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField
        id="organization-id"
        label="Organization id"
        value={organizationId}
        onChange={(event) => setOrganizationId(event.target.value)}
      />
      <Button type="submit" disabled={pending}>{pending ? "Assigning" : "Assign organization"}</Button>
    </form>
  );
}

export function UserActivity({ id }: { id: string }) {
  const logins = useInfiniteQuery({
    queryKey: queryKeys.userLogins(id),
    queryFn: ({ pageParam }) => getUserLogins(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const history = useInfiniteQuery({
    queryKey: queryKeys.userHistory(id),
    queryFn: ({ pageParam }) => getUserHistory(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const loginRows = logins.data?.pages.flatMap((page) => page.logins) ?? [];
  const historyRows = history.data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <div className="space-y-6">
      <DashboardCard title="Login history">
        {logins.isError ? <ErrorBlock message={getErrorMessage(logins.error)} onRetry={() => void logins.refetch()} /> : null}
        {logins.data && loginRows.length === 0 ? <EmptyBlock title="No login activity." /> : null}
        {loginRows.length > 0 ? (
          <ol>
            {loginRows.map((login) => (
              <li key={login.id} className="flex items-baseline justify-between gap-3 border-t border-border py-3 text-sm first:border-t-0 first:pt-0">
                <span className="font-medium">{loginResultLabel(login.result)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(login.createdAt)}</span>
              </li>
            ))}
          </ol>
        ) : null}
        {logins.hasNextPage ? (
          <Button type="button" variant="outline" disabled={logins.isFetchingNextPage} onClick={() => void logins.fetchNextPage()}>
            {logins.isFetchingNextPage ? "Loading" : "Load more"}
          </Button>
        ) : null}
      </DashboardCard>
      <DashboardCard title="Account history">
        {history.isError ? <ErrorBlock message={getErrorMessage(history.error)} onRetry={() => void history.refetch()} /> : null}
        {history.data && historyRows.length === 0 ? <EmptyBlock title="No account history." /> : null}
        {historyRows.length > 0 ? (
          <ol>
            {historyRows.map((entry) => {
              const detail = userHistoryDetail(entry.detail);
              return (
                <li key={entry.id} className="flex items-baseline justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{userHistoryLabel(entry.action)}</p>
                    <p className="truncate text-xs text-muted-foreground">{entry.actorEmail}{detail ? ` · ${detail}` : ""}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                </li>
              );
            })}
          </ol>
        ) : null}
        {history.hasNextPage ? (
          <Button type="button" variant="outline" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>
            {history.isFetchingNextPage ? "Loading" : "Load more"}
          </Button>
        ) : null}
      </DashboardCard>
    </div>
  );
}

export function UserSessions({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const sessions = useQuery({ queryKey: queryKeys.userSessions(id), queryFn: () => getUserSessions(id) });
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.userSessions(id) });
  }

  return (
    <DashboardCard
      title="Sessions"
      action={sessions.data && sessions.data.sessions.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => {
              setPending("all");
              setMessage(null);
              void revokeAllUserSessions(id)
                .then(() => refresh())
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(null));
            }}
          >
            {pending === "all" ? "Revoking" : "Revoke all"}
          </Button>
        ) : null}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {sessions.isError ? <ErrorBlock message={getErrorMessage(sessions.error)} onRetry={() => void sessions.refetch()} /> : null}
      {sessions.data && sessions.data.sessions.length === 0 ? <EmptyBlock title="No active sessions." /> : null}
      {sessions.data && sessions.data.sessions.length > 0 ? (
        <ol>
          {sessions.data.sessions.map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <p className="text-sm text-muted-foreground">{formatDateTime(session.createdAt)}</p>
              <Button
                type="button"
                variant="outline"
                disabled={pending !== null}
                onClick={() => {
                  setPending(session.id);
                  setMessage(null);
                  void revokeUserSession(id, session.id)
                    .then(() => refresh())
                    .catch((error: unknown) => setMessage(getErrorMessage(error)))
                    .finally(() => setPending(null));
                }}
              >
                {pending === session.id ? "Revoking" : "Revoke"}
              </Button>
            </li>
          ))}
        </ol>
      ) : null}
    </DashboardCard>
  );
}
