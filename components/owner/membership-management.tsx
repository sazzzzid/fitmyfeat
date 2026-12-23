"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { isPlanActionBlocked, SUSPENDED_PLAN_HINT } from "@/components/owner/membership-actions";
import { MembershipChangeDialog, type MembershipChangeMode } from "@/components/owner/membership-change-dialog";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { MemberQueryResult } from "@/components/owner/member-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { getErrorMessage } from "@/lib/api/client";
import {
  approveMembershipCancellation,
  getExpiredMemberships,
  getMembershipCancellations,
  getMembershipHistory,
  rejectMembershipCancellation,
  type ExpiredMembership,
} from "@/lib/api/membership-records";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime, formatPlanEnd, formatRupees } from "@/lib/format";

export function MembershipManagement() {
  const user = useCurrentUser();
  const capabilities = user.data ? memberCapabilities(user.data, PERMISSIONS.MEMBERSHIP_MANAGEMENT) : null;
  const expired = useQuery({
    queryKey: queryKeys.expiredMemberships,
    queryFn: getExpiredMemberships,
    enabled: capabilities?.view === true,
   
  });
  const cancellations = useQuery({
    queryKey: queryKeys.membershipCancellations,
    queryFn: getMembershipCancellations,
    enabled: capabilities?.view === true,
   
  });

  if (!user.data || !capabilities) {
    return null;
  }
  if (!capabilities.view) {
    return <ForbiddenBlock />;
  }
  if ((expired.isError && isMemberGymBlocked(expired.error)) || (cancellations.isError && isMemberGymBlocked(cancellations.error))) {
    return <MemberGymBlocked />;
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Plans stay on <Link href={ROUTES.ownerMembershipProducts} className="underline-offset-4 hover:underline">Membership Plans</Link>. A member still has one membership.
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Expired memberships={expired.data?.memberships ?? []} loading={expired.isLoading} error={expired.error} isError={expired.isError} onRetry={() => void expired.refetch()} canManage={capabilities.manage} />
        <Cancellations
          rows={cancellations.data?.cancellations ?? []}
          loading={cancellations.isLoading}
          error={cancellations.error}
          isError={cancellations.isError}
          onRetry={() => void cancellations.refetch()}
          canManage={capabilities.manage}
        />
      </div>
      <HistoryLookup canManage={capabilities.manage} />
    </div>
  );
}

function Expired({
  memberships,
  loading,
  error,
  isError,
  onRetry,
  canManage,
}: {
  memberships: ExpiredMembership[];
  loading: boolean;
  error: unknown;
  isError: boolean;
  onRetry: () => void;
  canManage: boolean;
}) {
  const [action, setAction] = useState<{ mode: MembershipChangeMode; member: ExpiredMembership } | null>(null);
  return (
    <DashboardCard title="Expired memberships">
      <p className="text-sm text-muted-foreground">Members who have not left and whose period has ended. Expired is the reported state, not a stored status.</p>
      <MemberQueryResult isLoading={loading} isError={isError} error={error} onRetry={onRetry}>
        {memberships.length === 0 ? <p className="text-sm text-muted-foreground">No expired memberships.</p> : null}
        <ul className="text-sm">
          {memberships.map((membership) => (
            <li key={membership.memberId} className="space-y-2 border-t border-border py-3 first:border-t-0 first:pt-0">
              <p className="font-medium">{membership.fullName}</p>
              <p className="text-muted-foreground">
                {membership.productName} · Ended {formatPlanEnd(membership.currentPeriodEnd)} · {membership.accountStatus}
              </p>
              {canManage ? (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-2">
                    {(["renew", "extend", "upgrade", "downgrade"] as const).map((mode) => (
                      <Button
                        key={mode}
                        type="button"
                        variant="outline"
                        className="h-8 capitalize"
                        disabled={isPlanActionBlocked(membership.accountStatus, mode)}
                        onClick={() => setAction({ mode, member: membership })}
                      >
                        {mode}
                      </Button>
                    ))}
                  </div>
                  {membership.accountStatus === "suspended" ? (
                    <p className="text-xs text-muted-foreground">{SUSPENDED_PLAN_HINT}</p>
                  ) : null}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </MemberQueryResult>
      {action ? (
        <MembershipChangeDialog
          mode={action.mode}
          memberId={action.member.memberId}
          memberName={action.member.fullName}
          open
          onOpenChange={(open) => {
            if (!open) {
              setAction(null);
            }
          }}
        />
      ) : null}
    </DashboardCard>
  );
}

function Cancellations({
  rows,
  loading,
  error,
  isError,
  onRetry,
  canManage,
}: {
  rows: { id: string; fullName?: string; reason: string; status: string; createdAt: string; decidedAt: string | null }[];
  loading: boolean;
  error: unknown;
  isError: boolean;
  onRetry: () => void;
  canManage: boolean;
}) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);

  async function decide(id: string, approve: boolean) {
    setMessage(null);
    try {
      await (approve ? approveMembershipCancellation(id) : rejectMembershipCancellation(id));
      await queryClient.invalidateQueries({ queryKey: ["memberships"] });
      toast.add({ title: approve ? "Cancellation approved." : "Cancellation rejected.", type: "success" });
    } catch (decideError) {
      setMessage(getErrorMessage(decideError));
    }
  }

  return (
    <DashboardCard title="Cancellation requests">
      <p className="text-sm text-muted-foreground">Approval ends the period now. It does not delete the membership or mark the member as left.</p>
      <MemberQueryResult isLoading={loading} isError={isError} error={error} onRetry={onRetry}>
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">No cancellation requests.</p> : null}
        <ul className="text-sm">
          {rows.map((row) => (
            <li key={row.id} className="space-y-1 border-t border-border py-3 first:border-t-0 first:pt-0">
              <p className="font-medium">{row.fullName ?? "Member"} · {STATUS_LABEL[row.status] ?? row.status}</p>
              <p>{row.reason}</p>
              <p className="text-muted-foreground">
                Requested {formatDateTime(row.createdAt)}
                {row.decidedAt ? ` · Decided ${formatDateTime(row.decidedAt)}` : ""}
              </p>
              {canManage && row.status === "requested" ? (
                <div className="mt-2 flex gap-2">
                  <Button type="button" className="h-8" onClick={() => void decide(row.id, true)}>Approve</Button>
                  <Button type="button" variant="outline" className="h-8" onClick={() => void decide(row.id, false)}>Reject</Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </MemberQueryResult>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
    </DashboardCard>
  );
}

function HistoryLookup({ canManage }: { canManage: boolean }) {
  const [memberId, setMemberId] = useState("");
  const [openId, setOpenId] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const history = useQuery({
    queryKey: queryKeys.membershipHistory(openId),
    queryFn: () => getMembershipHistory(openId),
    enabled: openId.length > 0,
   
  });

  return (
    <DashboardCard title="Membership history">
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          setOpenId(memberId.trim());
        }}
      >
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="history-member">Member id</Label>
          <Input id="history-member" value={memberId} onChange={(event) => setMemberId(event.target.value)} autoComplete="off" />
        </div>
        <Button type="submit" variant="outline">Open</Button>
      </form>
      {openId.length > 0 ? (
        <MemberQueryResult isLoading={history.isLoading} isError={history.isError} error={history.error} onRetry={() => void history.refetch()}>
          {history.data ? (
            <div className="space-y-4">
            <div className="grid items-start gap-6 lg:grid-cols-3">
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Plans</h3>
                {history.data.plans.length === 0 ? <p className="text-sm text-muted-foreground">No payments.</p> : (
                  <ul className="text-sm">
                    {history.data.plans.map((plan) => (
                      <li key={`${plan.action}-${plan.createdAt}`} className="border-t border-border py-3 first:border-t-0 first:pt-0">
                        {PLAN_ACTION[plan.action]} {plan.productName} · {formatRupees(plan.price)} · Paid {plan.paidOn}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Extensions</h3>
                {history.data.extensions.length === 0 ? <p className="text-sm text-muted-foreground">No extensions.</p> : (
                  <ul className="text-sm">
                    {history.data.extensions.map((extension) => (
                      <li key={extension.createdAt} className="border-t border-border py-3 first:border-t-0 first:pt-0">{extension.days} days · {formatDateTime(extension.createdAt)}</li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Cancellations</h3>
                {history.data.cancellations.length === 0 ? <p className="text-sm text-muted-foreground">No cancellation requests.</p> : (
                  <ul className="text-sm">
                    {history.data.cancellations.map((row) => (
                      <li key={row.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">{STATUS_LABEL[row.status]} · {row.reason}</li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
            {canManage ? <Button type="button" variant="outline" onClick={() => setCancelOpen(true)}>Request cancellation</Button> : null}
            </div>
          ) : null}
        </MemberQueryResult>
      ) : null}
      {cancelOpen ? (
        <MembershipChangeDialog
          mode="cancel"
          memberId={openId}
          memberName="This member"
          open
          onOpenChange={setCancelOpen}
        />
      ) : null}
    </DashboardCard>
  );
}

const PLAN_ACTION = { assign: "Assign", renew: "Renew", switch: "Switch" } as const;

const STATUS_LABEL: Record<string, string> = {
  requested: "Requested",
  approved: "Approved",
  rejected: "Rejected",
};
