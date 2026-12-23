"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { challengeBody, memberId, pointsChange, progressValue, referralBody, rewardBody } from "@/features/marketing/components/marketing-form";
import { MarketingSelect, MemberSelect } from "@/features/marketing/components/marketing-members";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import {
  adjustPoints,
  convertReferral,
  createChallenge,
  createReferral,
  createReward,
  grantReward,
  joinChallenge,
  saveChallengeProgress,
} from "@/features/marketing/api/marketing.fetchers";
import { marketingKeys } from "@/features/marketing/api/marketing.keys";
import { useLoyalty } from "@/features/marketing/api/marketing.hooks";

export function MarketingLoyalty() {
  const client = useQueryClient();
  const accounts = useLoyalty();
  const [member, setMember] = useState("");
  const [points, setPoints] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Points">
      <QueryResult isLoading={accounts.isLoading} isError={accounts.isError} error={accounts.error} onRetry={() => void accounts.refetch()}>
        <ul className="text-sm">{accounts.data?.accounts.map((account) => <li key={account.memberId} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0"><span>{account.fullName}</span><span className="tabular-nums">{account.points}</span></li>)}</ul>
      </QueryResult>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const id = memberId(member);
        const change = pointsChange(points);
        if (typeof id !== "string" || typeof change !== "number") return setError("Marketing values are not valid");
        setError(null);
        void adjustPoints(id, change).then(() => {
          setPoints("");
          void client.invalidateQueries({ queryKey: marketingKeys.marketingLoyalty });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <MemberSelect value={member} onChange={setMember} />
        <Field label="Add or remove points" value={points} onChange={setPoints} />
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Update points</Button>
      </form>
    </DashboardCard>
  );
}

export function MarketingReferrals() {
  const [draft, setDraft] = useState({ referrerId: "", referredName: "", referredContact: "" });
  const [created, setCreated] = useState<{ id: string; status: string; points?: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Referrals">
      <p className="text-sm text-muted-foreground">The program must be enabled. Converting adds the configured points, including zero.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = referralBody(draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void createReferral(body).then((row) => setCreated([row, ...created])).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <MemberSelect label="Referrer" value={draft.referrerId} onChange={(referrerId) => setDraft({ ...draft, referrerId })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" value={draft.referredName} maxLength={80} onChange={(referredName) => setDraft({ ...draft, referredName })} />
          <Field label="Contact" value={draft.referredContact} maxLength={80} onChange={(referredContact) => setDraft({ ...draft, referredContact })} />
        </div>
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Add referral</Button>
      </form>
      <ul className="text-sm">
        {created.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-3 first:border-t-0 first:pt-0">
            <span>{row.status}{row.points === undefined ? "" : ` · ${row.points} points`}</span>
            {row.status === "pending" ? <Button type="button" variant="outline" size="sm" onClick={() => void convertReferral(row.id).then((converted) => setCreated(created.map((item) => item.id === row.id ? { ...item, ...converted } : item))).catch((caught: unknown) => setError(getErrorMessage(caught)))}>Convert</Button> : null}
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}

export function MarketingChallenges() {
  const [draft, setDraft] = useState({ name: "", goal: "", startsOn: "", endsOn: "" });
  const [challenges, setChallenges] = useState<{ id: string; name: string }[]>([]);
  const [entries, setEntries] = useState<{ id: string; progress: number }[]>([]);
  const [member, setMember] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [progress, setProgress] = useState("");
  const [entryId, setEntryId] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Challenges">
      <p className="text-sm text-muted-foreground">Progress is entered by the gym.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = challengeBody(draft);
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void createChallenge(body).then((row) => setChallenges([row, ...challenges])).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" value={draft.name} maxLength={80} onChange={(name) => setDraft({ ...draft, name })} />
          <Field label="Goal" value={draft.goal} maxLength={200} onChange={(goal) => setDraft({ ...draft, goal })} />
          <Field label="Starts" value={draft.startsOn} onChange={(startsOn) => setDraft({ ...draft, startsOn })} />
          <Field label="Ends" value={draft.endsOn} onChange={(endsOn) => setDraft({ ...draft, endsOn })} />
        </div>
        <Button type="submit">Add challenge</Button>
      </form>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const id = memberId(member);
        if (typeof id !== "string" || !challengeId) return setError("Marketing values are not valid");
        setError(null);
        void joinChallenge(challengeId, id).then((row) => setEntries([row, ...entries])).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="space-y-2">
          <Label>Challenge</Label>
          <MarketingSelect value={challengeId} onChange={setChallengeId}>
            <option value="">Choose</option>
            {challenges.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </MarketingSelect>
        </div>
        <MemberSelect value={member} onChange={setMember} />
        <Button type="submit">Join</Button>
      </form>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const next = progressValue(progress);
        if (typeof next !== "number" || !entryId) return setError("Marketing values are not valid");
        setError(null);
        void saveChallengeProgress(entryId, next).then((row) => setEntries(entries.map((item) => item.id === row.id ? { ...item, progress: row.progress } : item))).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="space-y-2">
          <Label>Entry</Label>
          <MarketingSelect value={entryId} onChange={setEntryId}>
            <option value="">Choose</option>
            {entries.map((item) => <option key={item.id} value={item.id}>{item.progress}</option>)}
          </MarketingSelect>
        </div>
        <Field label="Progress" value={progress} onChange={setProgress} />
        <Button type="submit">Save progress</Button>
      </form>
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </DashboardCard>
  );
}

export function MarketingRewards() {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [pointsCost, setPointsCost] = useState("");
  const [rewards, setRewards] = useState<{ id: string; name: string; pointsCost: number }[]>([]);
  const [rewardId, setRewardId] = useState("");
  const [member, setMember] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Rewards">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = rewardBody({ name, pointsCost });
        if ("error" in body) return setError(body.error ?? "Marketing values are not valid");
        setError(null);
        void createReward(body).then((row) => { setRewards([row, ...rewards]); toast.add({ title: "Reward saved", type: "success" }); }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name" value={name} maxLength={80} onChange={setName} />
          <Field label="Points cost" value={pointsCost} onChange={setPointsCost} />
        </div>
        <Button type="submit">Add reward</Button>
      </form>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const id = memberId(member);
        if (typeof id !== "string" || !rewardId) return setError("Marketing values are not valid");
        setError(null);
        void grantReward(rewardId, id).then(() => void client.invalidateQueries({ queryKey: marketingKeys.marketingLoyalty })).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="space-y-2">
          <Label>Reward</Label>
          <MarketingSelect value={rewardId} onChange={setRewardId}>
            <option value="">Choose</option>
            {rewards.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.pointsCost}</option>)}
          </MarketingSelect>
        </div>
        <MemberSelect value={member} onChange={setMember} />
        {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
        <Button type="submit">Grant</Button>
      </form>
    </DashboardCard>
  );
}

function Field({ label, value, maxLength, onChange }: { label: string; value: string; maxLength?: number; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
