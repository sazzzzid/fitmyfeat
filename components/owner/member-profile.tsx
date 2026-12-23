"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { MemberDialog } from "@/components/owner/member-dialog";
import { MembershipActionDialog } from "@/components/owner/membership-action-dialog";
import { memberCapabilities } from "@/components/owner/member-capabilities";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { documentFileError, noteBody } from "@/components/owner/member-record-form";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { MemberQueryResult } from "@/components/owner/member-query";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage } from "@/lib/api/client";
import { getGymConfiguration } from "@/lib/api/gym-configuration";
import {
  addMemberNote,
  deleteMemberDocument,
  downloadMemberDocument,
  getMemberHistory,
  getMemberProfile,
  setMemberAccountStatus,
  transferMember,
  uploadMemberDocument,
} from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDate, formatDateTime } from "@/lib/format";
import { genderLabel } from "@/components/owner/member-gender";
import { memberContactText } from "@/components/owner/member-contact";
import type { AccountStatus, MemberProfile } from "@/types/member";

const ACCOUNT_LABEL: Record<AccountStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
};

const MEMBERSHIP_LABEL = { active: "Active", expiringSoon: "Expiring Soon", frozen: "Frozen", expired: "Expired" } as const;
const MEMBERSHIP_TONE: Record<keyof typeof MEMBERSHIP_LABEL, StatusTone> = {
  active: "success",
  expiringSoon: "warning",
  frozen: "info",
  expired: "destructive",
};

export function MemberProfileScreen({ id }: { id: string }) {
  const user = useCurrentUser();
  const capabilities = user.data ? memberCapabilities(user.data) : null;
  const profile = useQuery({
    queryKey: queryKeys.memberProfile(id),
    queryFn: () => getMemberProfile(id),
    enabled: capabilities?.view === true && id.length > 0,
   
  });

  if (!user.data || !capabilities) {
    return null;
  }
  if (!capabilities.view) {
    return <ForbiddenBlock />;
  }
  if (profile.isError && isMemberGymBlocked(profile.error)) {
    return <MemberGymBlocked />;
  }

  return (
    <MemberQueryResult isLoading={profile.isLoading} isError={profile.isError} error={profile.error} onRetry={() => void profile.refetch()}>
      {profile.data ? (
        <div className="space-y-6">
          <p className="text-sm">
            <Link href={ROUTES.ownerMembers} className="text-muted-foreground underline-offset-4 hover:underline">Members</Link>
          </p>
          <ProfileHeader member={profile.data} canManage={capabilities.manage} />
          <Notes member={profile.data} canManage={capabilities.manage} />
          <Documents member={profile.data} canManage={capabilities.manage} />
          <History memberId={profile.data.id} />
          <Transfer member={profile.data} canManage={capabilities.manage} />
        </div>
      ) : null}
    </MemberQueryResult>
  );
}

function ProfileHeader({ member, canManage }: { member: MemberProfile; canManage: boolean }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const left = member.leftAt !== null;

  async function changeStatus(status: AccountStatus) {
    setPending(true);
    setError(null);
    try {
      const saved = await setMemberAccountStatus(member.id, status);
      queryClient.setQueryData(queryKeys.memberProfile(member.id), saved);
      await queryClient.invalidateQueries({ queryKey: queryKeys.members });
    } catch (statusError) {
      setError(getErrorMessage(statusError));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard
      title={
        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span>{member.fullName}</span>
          <span className="text-sm font-normal text-muted-foreground">
            Member code <span className="tabular-nums text-foreground">{member.memberCode}</span>
          </span>
        </span>
      }
      action={canManage ? <Button type="button" variant="outline" onClick={() => setEditing(true)}>Edit</Button> : undefined}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-sm text-muted-foreground">{memberContactText(member.contact)}</p>
        <p className="text-sm">
          <span className="text-muted-foreground">Gender </span>
          {genderLabel(member.gender)}
        </p>
        <p className="text-sm">
          <span className="text-muted-foreground">Joining date </span>
          {formatDate(member.createdAt)}
        </p>
        <StatusText label={ACCOUNT_LABEL[member.accountStatus]} tone={member.accountStatus === "active" ? "success" : member.accountStatus === "inactive" ? "muted" : "warning"} />
        {member.membership ? (
          <StatusText label={MEMBERSHIP_LABEL[member.membership.status]} tone={MEMBERSHIP_TONE[member.membership.status]} />
        ) : (
          <span className="text-sm text-muted-foreground">No membership</span>
        )}
        {left ? (
          <span className="flex items-center gap-2">
            <StatusText label="Left" tone="muted" />
            <span className="text-sm text-muted-foreground">{formatDateTime(member.leftAt ?? "")}</span>
          </span>
        ) : null}
      </div>
      {member.membership || member.branch ? (
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          {member.membership ? (
            <>
              <div>
                <dt className="text-muted-foreground">Plan</dt>
                <dd className="mt-1 font-medium">{member.membership.productName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Ends</dt>
                <dd className="mt-1 font-medium">{formatDate(member.membership.currentPeriodEnd)}</dd>
              </div>
            </>
          ) : null}
          {member.branch ? (
            <div>
              <dt className="text-muted-foreground">Branch</dt>
              <dd className="mt-1 font-medium">{member.branch.name}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {member.tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {member.tags.map((item) => (
            <span key={item} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{item}</span>
          ))}
        </div>
      ) : null}
      {member.notes ? <p className="text-sm text-muted-foreground">{member.notes}</p> : null}
      {canManage && !left ? (
        <div className="flex flex-wrap gap-2">
          {member.accountStatus !== "active" ? <Button type="button" variant="outline" disabled={pending} onClick={() => void changeStatus("active")}>Activate</Button> : null}
          {member.accountStatus !== "inactive" ? <Button type="button" variant="outline" disabled={pending} onClick={() => void changeStatus("inactive")}>Deactivate</Button> : null}
          {member.accountStatus !== "suspended" ? <Button type="button" variant="outline" disabled={pending} onClick={() => void changeStatus("suspended")}>Suspend</Button> : null}
        </div>
      ) : null}
      {canManage && left ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setRestoring(true)}>Restore</Button>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <p className="text-xs text-muted-foreground">Account status does not mark the member as left and does not freeze the membership. Leave is a separate action on the members list.</p>
      <MemberDialog open={editing} member={member} onOpenChange={setEditing} />
      {/* Restore refreshes every `["members"]` query, which includes this profile. */}
      <MembershipActionDialog action="restore" member={member} open={restoring} onOpenChange={setRestoring} />
    </DashboardCard>
  );
}

function Notes({ member, canManage }: { member: MemberProfile; canManage: boolean }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const left = member.leftAt !== null;

  async function add() {
    const note = noteBody(body);
    if (typeof note !== "string") {
      setError(note.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await addMemberNote(member.id, note);
      setBody("");
      await queryClient.invalidateQueries({ queryKey: queryKeys.memberProfile(member.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.memberHistory(member.id) });
    } catch (noteError) {
      setError(getErrorMessage(noteError));
    } finally {
      setPending(false);
    }
  }

  return (
    <DashboardCard title="Internal notes">
      <p className="text-sm text-muted-foreground">These notes stay off the profile note field.</p>
      {member.entries.length === 0 ? <p className="text-sm text-muted-foreground">No internal notes.</p> : null}
      <ul className="space-y-3">
        {member.entries.map((entry) => (
          <li key={entry.id} className="border-t border-border pt-3 text-sm first:border-t-0 first:pt-0">
            <p>{entry.body}</p>
            <p className="mt-1 text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
          </li>
        ))}
      </ul>
      {canManage && !left ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="internal-note">Add a note</Label>
            <Textarea id="internal-note" value={body} onChange={(event) => setBody(event.target.value)} />
          </div>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <Button type="button" disabled={pending} onClick={() => void add()}>{pending ? "Saving" : "Add note"}</Button>
        </>
      ) : null}
    </DashboardCard>
  );
}

function Documents({ member, canManage }: { member: MemberProfile; canManage: boolean }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const left = member.leftAt !== null;

  async function upload(picked: File | undefined) {
    if (!picked) {
      return;
    }
    const file = await optimizeImage(picked, "screenshot");
    const problem = documentFileError(file);
    if (problem) {
      setError(problem);
      return;
    }
    setPending(true);
    setError(null);
    try {
      await uploadMemberDocument(member.id, file);
      await queryClient.invalidateQueries({ queryKey: queryKeys.memberProfile(member.id) });
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setPending(false);
    }
  }

  async function remove(documentId: string) {
    setError(null);
    try {
      await deleteMemberDocument(member.id, documentId);
      await queryClient.invalidateQueries({ queryKey: queryKeys.memberProfile(member.id) });
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  return (
    <DashboardCard title="Documents">
      <p className="text-sm text-muted-foreground">Private files. At most 10. PDF, PNG, JPEG, or WEBP, up to 2 MB.</p>
      {member.documents.length === 0 ? <p className="text-sm text-muted-foreground">No documents.</p> : null}
      <ul className="space-y-3">
        {member.documents.map((document) => (
          <li key={document.id} className="flex items-center justify-between gap-3 border-t border-border pt-3 text-sm first:border-t-0 first:pt-0">
            <span>{document.fileName}</span>
            <span className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => void downloadMemberDocument(member.id, document.id, document.fileName).catch((downloadError: unknown) => setError(getErrorMessage(downloadError)))}>
                Download
              </Button>
              {canManage && !left ? (
                <Button type="button" variant="outline" onClick={() => void remove(document.id)}>Delete</Button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {canManage && !left && member.documents.length < 10 ? (
        <input
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          disabled={pending}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void upload(file);
          }}
          className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-2.5 file:py-1 file:text-sm file:font-medium file:text-foreground"
        />
      ) : null}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
    </DashboardCard>
  );
}

function History({ memberId }: { memberId: string }) {
  const history = useQuery({
    queryKey: queryKeys.memberHistory(memberId),
    queryFn: () => getMemberHistory(memberId),
  });
  return (
    <DashboardCard title="History">
      <MemberQueryResult isLoading={history.isLoading} isError={history.isError} error={history.error} onRetry={() => void history.refetch()}>
        {history.data && history.data.events.length === 0 ? <p className="text-sm text-muted-foreground">No history.</p> : null}
        {history.data ? (
          <ul className="space-y-3">
            {history.data.events.map((event, index) => (
              <li key={`${event.kind}-${event.createdAt}-${index}`} className="border-t border-border pt-3 text-sm first:border-t-0 first:pt-0">
                <p className="font-medium">{event.label}</p>
                <p className="mt-1 text-muted-foreground">{formatDateTime(event.createdAt)}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </MemberQueryResult>
    </DashboardCard>
  );
}

function Transfer({ member, canManage }: { member: MemberProfile; canManage: boolean }) {
  const { can } = usePermissions();
  const queryClient = useQueryClient();
  const [branchId, setBranchId] = useState(member.branch?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const canReadBranches = can(PERMISSIONS.MANAGE_GYM_SETUP);
  const configuration = useQuery({
    queryKey: queryKeys.gymConfiguration,
    queryFn: getGymConfiguration,
    enabled: canManage && member.leftAt === null && canReadBranches,
   
  });

  if (!canManage || member.leftAt !== null) {
    return null;
  }
  if (canReadBranches && configuration.isLoading) {
    return null;
  }
  if (canReadBranches && configuration.data && configuration.data.branches.length === 0) {
    return null;
  }

  async function move() {
    if (branchId.length === 0) {
      setError("Branch was not found");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const saved = await transferMember(member.id, branchId);
      queryClient.setQueryData(queryKeys.memberProfile(member.id), saved);
      await queryClient.invalidateQueries({ queryKey: queryKeys.memberHistory(member.id) });
      toast.add({ title: "Member transferred", type: "success" });
    } catch (transferError) {
      setError(getErrorMessage(transferError));
    } finally {
      setPending(false);
    }
  }

  const branches = configuration.data?.branches ?? [];
  return (
    <DashboardCard title="Transfer">
      {branches.length > 0 ? (
        <div className="space-y-2">
          <Label htmlFor="transfer-branch">Branch</Label>
          <select
            id="transfer-branch"
            value={branchId}
            onChange={(event) => setBranchId(event.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="">Choose a branch</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>{branch.name}</option>
            ))}
          </select>
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="transfer-branch-id">Branch id</Label>
          <input id="transfer-branch-id" value={branchId} onChange={(event) => setBranchId(event.target.value)} className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" />
        </div>
      )}
      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
      <Button type="button" disabled={pending} onClick={() => void move()}>{pending ? "Transferring" : "Transfer"}</Button>
    </DashboardCard>
  );
}
