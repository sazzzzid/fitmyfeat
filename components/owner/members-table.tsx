"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ExternalLinkIcon, EyeIcon, UserRoundIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AssignMembershipDialog, type MembershipSaleMode } from "@/components/owner/assign-membership-dialog";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { canEditMember, visibleMembershipActions, type MemberCapabilities } from "@/components/owner/member-capabilities";
import { membersQueryStatus, type AccountListFilter, type MemberListFilter } from "@/components/owner/member-filter";
import { memberImageUrl } from "@/components/owner/member-image";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { membershipActions, type MembershipActionName } from "@/components/owner/membership-actions";
import {
  MembershipActionDialog,
  type MembershipConfirmAction,
} from "@/components/owner/membership-action-dialog";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { memberPath } from "@/constants/routes";
import { getMembers } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDate, formatPaise } from "@/lib/format";
import type { AccountStatus, Member, MembershipStatus } from "@/types/member";

const STATUS_LABEL: Record<MembershipStatus, string> = {
  active: "Active",
  frozen: "Frozen",
  expired: "Expired",
};

const STATUS_TONE: Record<MembershipStatus, StatusTone> = {
  active: "success",
  frozen: "info",
  expired: "warning",
};

const ACCOUNT_LABEL: Record<AccountStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
};

const ACTION_LABEL: Record<MembershipActionName, string> = {
  assign: "Assign",
  renew: "Renew",
  switch: "Switch",
  freeze: "Freeze",
  unfreeze: "Unfreeze",
  leave: "Mark left",
  restore: "Restore",
};

function emptyState(filter: MemberListFilter): { title: string; description?: string } {
  if (filter === "current") {
    return {
      title: "No current members.",
      description: "Add a member to start assigning memberships.",
    };
  }
  if (filter === "left") {
    return { title: "No members have left." };
  }
  return { title: "No members match this filter." };
}

export function MembersTable({
  filter,
  query,
  account,
  tag,
  capabilities,
  onEdit,
}: {
  filter: MemberListFilter;
  query: string;
  account: AccountListFilter;
  tag: string;
  capabilities: MemberCapabilities;
  onEdit: (member: Member) => void;
}) {
  const [search, setSearch] = useState(() => query.trim());
  const { cursor, setCursor } = useListCursor();
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const accountStatus = account === "all" ? undefined : account;
  const listKey = `${filter}|${search}|${accountStatus ?? ""}|${tag.trim()}`;
  const seenList = useRef(listKey);
  useEffect(() => {
    if (seenList.current === listKey) {
      return;
    }
    seenList.current = listKey;
    setCursor(null);
  }, [listKey, setCursor]);
  const members = useQuery({
    queryKey: queryKeys.membersList(filter, search, accountStatus ?? "", tag.trim(), cursor),
    queryFn: () => getMembers(membersQueryStatus(filter), search, { accountStatus, tag }, cursor),
  });
  const [photo, setPhoto] = useState<Member | null>(null);
  const [sale, setSale] = useState<{ mode: MembershipSaleMode; member: Member } | null>(null);
  const [confirming, setConfirming] = useState<{ action: MembershipConfirmAction; member: Member } | null>(null);

  function runAction(action: MembershipActionName, member: Member) {
    if (action === "assign" || action === "switch") {
      setSale({ mode: action, member });
      return;
    }
    setConfirming({ action, member });
  }

  const empty = emptyState(filter);
  const rows = members.data?.members ?? [];

  if (members.isError && isMemberGymBlocked(members.error)) {
    return <MemberGymBlocked />;
  }

  return (
    <QueryResult
      isLoading={members.isLoading}
      isError={members.isError}
      error={members.error}
      onRetry={() => void members.refetch()}
    >
      {members.data && rows.length === 0 ? (
        <EmptyBlock
          title={search.length > 0 ? "No members match this search." : empty.title}
          description={search.length > 0 ? undefined : empty.description}
        />
      ) : members.data ? (
        <>
          <p className="text-sm text-muted-foreground">{rows.length === 1 ? "1 member" : `${rows.length} members`}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ends</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((member) => {
                const membership = member.membership;
                const visible = visibleMembershipActions(membershipActions(member), capabilities);
                const menuActions = visible.filter((action) => action !== "assign");
                const allowEdit = canEditMember(capabilities);
                return (
                  <TableRow key={member.id}>
                    <TableCell>
                      <Link href={memberPath(member.id)} className="font-medium underline-offset-4 hover:underline">
                        {member.fullName}
                      </Link>
                      {member.leftAt ? (
                        <span className="mt-0.5 block text-xs text-muted-foreground">Left {formatDate(member.leftAt)}</span>
                      ) : null}
                      {member.tags.length > 0 ? (
                        <span className="mt-0.5 block max-w-48 truncate text-xs text-muted-foreground">
                          {member.tags.slice(0, 3).join(", ")}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{member.contact}</TableCell>
                    <TableCell>
                      <StatusText
                        label={ACCOUNT_LABEL[member.accountStatus ?? "active"]}
                        tone={member.accountStatus === "suspended" ? "warning" : member.accountStatus === "inactive" ? "muted" : "success"}
                      />
                    </TableCell>
                    <TableCell>{membership ? membership.productName : "No membership"}</TableCell>
                    <TableCell>
                      {membership ? (
                        <StatusText label={STATUS_LABEL[membership.status]} tone={STATUS_TONE[membership.status]} />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {membership ? (
                        <span>
                          {formatDate(membership.currentPeriodEnd)}
                          <span className="text-muted-foreground"> · {formatPaise(membership.pricePaise)}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`View photo of ${member.fullName}`}
                          onClick={() => setPhoto(member)}
                        >
                          <EyeIcon />
                        </Button>
                        {visible.includes("assign") ? (
                          <Button type="button" className="h-8" onClick={() => runAction("assign", member)}>
                            Assign
                          </Button>
                        ) : null}
                        {menuActions.length > 0 || allowEdit ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={<Button type="button" variant="outline" className="h-8" />}
                            >
                              Actions
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {menuActions.map((action) => (
                                <DropdownMenuItem key={action} onClick={() => runAction(action, member)}>
                                  {ACTION_LABEL[action]}
                                </DropdownMenuItem>
                              ))}
                              {allowEdit ? (
                                <DropdownMenuItem onClick={() => onEdit(member)}>Edit</DropdownMenuItem>
                              ) : null}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <PageControls
            cursor={cursor}
            nextCursor={members.data?.nextCursor}
            onFirst={() => setCursor(null)}
            onNext={() => setCursor(members.data?.nextCursor ?? null)}
          />
          <MemberPhotoDialog member={photo} onOpenChange={(open) => { if (!open) setPhoto(null); }} />
          <AssignMembershipDialog
            mode={sale?.mode ?? "assign"}
            member={sale?.member ?? null}
            open={sale !== null}
            onOpenChange={(open) => {
              if (!open) {
                setSale(null);
              }
            }}
            onSaved={() => setCursor(null)}
          />
          <MembershipActionDialog
            action={confirming?.action ?? null}
            member={confirming?.member ?? null}
            open={confirming !== null}
            onOpenChange={(open) => {
              if (!open) {
                setConfirming(null);
              }
            }}
            onSaved={() => setCursor(null)}
          />
        </>
      ) : null}
    </QueryResult>
  );
}

function MemberPhotoDialog({ member, onOpenChange }: { member: Member | null; onOpenChange: (open: boolean) => void }) {
  const src = member ? memberImageUrl(member.imageValue) : null;
  return (
    <Dialog open={member !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="truncate">{member?.fullName ?? "Member"}</DialogTitle>
          <DialogDescription className="truncate">{member?.contact ?? "Member photo"}</DialogDescription>
        </DialogHeader>
        <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
          {src ? (
            // The photo is a user-uploaded file served by the API, not a bundled image.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`Photo of ${member?.fullName ?? "member"}`} width={448} height={448} className="size-full object-contain" />
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 text-center">
              <span className="flex size-14 items-center justify-center rounded-full border border-border bg-background">
                <UserRoundIcon className="size-6 text-muted-foreground" aria-hidden />
              </span>
              <p className="text-sm font-medium">No photo</p>
              <p className="text-xs text-muted-foreground">Members added by import start without a photo.</p>
            </div>
          )}
        </div>
        {member ? (
          <DialogFooter>
            {src ? (
              <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                <ExternalLinkIcon aria-hidden />
                Open original
              </a>
            ) : null}
            <Link href={memberPath(member.id)} className={buttonVariants()}>
              View profile
            </Link>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
