"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { messageBody } from "@/components/owner/member-app-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { createMemberAppMessage, getMemberAppAccounts, getMemberAppMessages, setMemberAppAccess } from "@/lib/api/member-app";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";

const STATUS_LABEL = { active: "Active", inactive: "Inactive", suspended: "Suspended" } as const;

export function MemberAppAccounts() {
  const client = useQueryClient();
  const accounts = useQuery({ queryKey: queryKeys.memberAppAccounts, queryFn: getMemberAppAccounts, retry: false });
  const [error, setError] = useState<string | null>(null);

  return (
    <DashboardCard title="App access">
      <p className="text-sm text-muted-foreground">Turning the app off does not change account status, membership, or whether the member has left. Members do not sign in.</p>
      <QueryResult isLoading={accounts.isLoading} isError={accounts.isError} error={accounts.error} onRetry={() => void accounts.refetch()}>
        <ul className="text-sm">
          {accounts.data?.accounts.map((account) => (
            <li key={account.memberId} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <span>
                <span className="font-medium">{account.fullName}</span>
                <span className="mt-0.5 block text-muted-foreground">
                  {STATUS_LABEL[account.accountStatus]} · {account.appEnabled ? "App on" : "App off"}
                </span>
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => {
                setError(null);
                void setMemberAppAccess(account.memberId, !account.appEnabled).then(() => {
                  void client.invalidateQueries({ queryKey: queryKeys.memberAppAccounts });
                }).catch((caught: unknown) => setError(getErrorMessage(caught)));
              }}>{account.appEnabled ? "Turn off" : "Turn on"}</Button>
            </li>
          ))}
        </ul>
        {accounts.data?.accounts.length === 0 ? <p className="text-sm text-muted-foreground">No members are on the app list.</p> : null}
      </QueryResult>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </DashboardCard>
  );
}

export function MemberAppMessages() {
  const client = useQueryClient();
  const accounts = useQuery({ queryKey: queryKeys.memberAppAccounts, queryFn: getMemberAppAccounts, retry: false });
  const [memberId, setMemberId] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const messages = useQuery({
    queryKey: queryKeys.memberAppMessages(memberId),
    queryFn: () => getMemberAppMessages(memberId || undefined),
    retry: false,
  });

  return (
    <DashboardCard title="Member messages">
      <p className="text-sm text-muted-foreground">These are stored only. They are not the SMS or WhatsApp messages, and nothing is sent.</p>
      <div className="space-y-2">
        <Label htmlFor="member-app-message-filter">Member</Label>
        <select id="member-app-message-filter" className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" value={memberId} onChange={(event) => setMemberId(event.target.value)}>
          <option value="">All members</option>
          {accounts.data?.accounts.map((account) => <option key={account.memberId} value={account.memberId}>{account.fullName}</option>)}
        </select>
      </div>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const payload = messageBody({ memberId: recipientId, body });
        if ("error" in payload) {
          setError(payload.error);
          return;
        }
        setError(null);
        void createMemberAppMessage(payload).then(() => {
          setBody("");
          void client.invalidateQueries({ queryKey: ["member-app", "messages"] });
          toast.add({ title: "Message recorded", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="space-y-2">
          <Label htmlFor="member-app-recipient">Recipient</Label>
          <select id="member-app-recipient" className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" value={recipientId} onChange={(event) => setRecipientId(event.target.value)}>
            <option value="">Choose a member</option>
            {accounts.data?.accounts.map((account) => <option key={account.memberId} value={account.memberId}>{account.fullName}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="member-app-message">Message</Label>
          <Textarea id="member-app-message" value={body} maxLength={500} onChange={(event) => setBody(event.target.value)} />
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Record message</Button>
      </form>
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
    </DashboardCard>
  );
}
