"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { EllipsisVerticalIcon, ExternalLinkIcon, EyeIcon, PencilIcon, UserRoundIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { AssignMembershipDialog, type MembershipSaleMode } from "@/components/owner/assign-membership-dialog";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { canEditMember, visibleMembershipActions } from "@/components/owner/member-capabilities";
import { type MemberCapabilities } from "@/lib/session/member-capabilities";
import { membersQueryStatus, type AccountListFilter, type MemberListFilter } from "@/components/owner/member-filter";
import { memberContactText } from "@/components/owner/member-contact";
import { memberImageUrl } from "@/components/owner/member-image";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import {
  isPlanActionBlocked,
  membershipActions,
  SUSPENDED_PLAN_HINT,
  type MembershipActionName,
} from "@/components/owner/membership-actions";
import {
  MembershipActionDialog,
  type MembershipConfirmAction,
} from "@/components/owner/membership-action-dialog";
import { EmptyBlock } from "@/components/layout/page-states";
import { MemberQueryResult } from "@/components/owner/member-query";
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
import { formatDate, formatPlanEnd } from "@/lib/format";
import type { Member, MembershipStatus } from "@/types/member";

const STATUS_LABEL: Record<MembershipStatus, string> = {
  active: "Active",
  expiringSoon: "Expiring Soon",
  frozen: "Frozen",
  expired: "Expired",
};

const STATUS_TONE: Record<MembershipStatus, StatusTone> = {
  active: "success",
  expiringSoon: "warning",
  frozen: "info",
  expired: "destructive",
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
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const accountStatus = account === "all" ? undefined : account;
  const members = useInfiniteQuery({
    queryKey: queryKeys.membersList(filter, search, accountStatus ?? "", tag.trim()),
    queryFn: ({ pageParam }) => getMembers(membersQueryStatus(filter), search, { accountStatus, tag }, pageParam),
    initialPageParam: "",
    getNextPageParam: (page) => (typeof page.nextCursor === "string" && page.nextCursor.length > 0 ? page.nextCursor : undefined),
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
  const rows = members.data?.pages.flatMap((page) => page.members) ?? [];

  if (members.isError && isMemberGymBlocked(members.error)) {
    return <MemberGymBlocked />;
  }

  return (
    <MemberQueryResult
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
          {/* Fixed layout gives the Member column only the space left over, so the table keeps a
              minimum width and scrolls on narrow screens instead of shrinking that column to nothing. */}
          <Table className="min-w-[69rem] table-fixed">
            <colgroup>
              <col className="w-[5.5rem]" />
              <col />
              <col className="w-[9rem]" />
              <col className="w-[7.5rem]" />
              <col className="w-[9rem]" />
              <col className="w-[7.5rem]" />
              <col className="w-[7.5rem]" />
              <col className="w-[8.75rem]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead>Member Id</TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Joined</TableHead>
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
                const allowEdit = canEditMember(capabilities);
                return (
                  <TableRow key={member.id}>
                    <TableCell className="tabular-nums">{member.memberCode}</TableCell>
                    <TableCell className="min-w-0 whitespace-normal">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted/40">
                          <MemberPhoto member={member} />
                        </span>
                        <div className="min-w-0">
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
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="truncate" title={memberContactText(member.contact)}>{memberContactText(member.contact)}</TableCell>
                    <TableCell>{formatDate(member.createdAt)}</TableCell>
                    <TableCell className="truncate" title={membership?.productName}>{membership ? membership.productName : <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell>
                      {membership ? (
                        <StatusText label={STATUS_LABEL[membership.status]} tone={STATUS_TONE[membership.status]} />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {membership ? formatPlanEnd(membership.currentPeriodEnd) : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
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
                        {allowEdit ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Edit ${member.fullName}`}
                            onClick={() => onEdit(member)}
                          >
                            <PencilIcon />
                          </Button>
                        ) : null}
                        {visible.length > 0 ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  aria-label={`More actions for ${member.fullName}`}
                                />
                              }
                            >
                              <EllipsisVerticalIcon />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {visible.some((action) => isPlanActionBlocked(member.accountStatus, action)) ? (
                                <p className="max-w-56 px-1.5 py-1 text-xs text-muted-foreground">{SUSPENDED_PLAN_HINT}</p>
                              ) : null}
                              {visible.map((action) => (
                                <DropdownMenuItem
                                  key={action}
                                  disabled={isPlanActionBlocked(member.accountStatus, action)}
                                  onClick={() => runAction(action, member)}
                                >
                                  {ACTION_LABEL[action]}
                                </DropdownMenuItem>
                              ))}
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
          {members.hasNextPage ? (
            <div className="flex justify-center">
              <Button type="button" variant="outline" disabled={members.isFetchingNextPage} onClick={() => void members.fetchNextPage()}>
                {members.isFetchingNextPage ? "Loading" : "Load more"}
              </Button>
            </div>
          ) : null}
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
            onSaved={() => void members.refetch()}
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
            onSaved={() => void members.refetch()}
          />
        </>
      ) : null}
    </MemberQueryResult>
  );
}

/**
 * The photo request can fail with 401, 403, or 404, so a failed URL falls back to the placeholder.
 * A replaced photo has a new `?v=`, so its URL is tried again.
 */
function useMemberPhoto(imageValue: string | null | undefined) {
  const url = memberImageUrl(imageValue);
  const [failed, setFailed] = useState<string | null>(null);
  return { src: url !== null && url !== failed ? url : null, onError: () => setFailed(url) };
}

function MemberPhoto({ member }: { member: Member }) {
  const { src, onError } = useMemberPhoto(member.imageValue);
  if (!src) {
    return <UserRoundIcon className="size-4 text-muted-foreground" aria-hidden />;
  }
  return (
    // A private file served by the API with the session cookie. A plain img sends that cookie.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={36} height={36} className="size-full object-cover" onError={onError} />
  );
}

function MemberPhotoDialog({ member, onOpenChange }: { member: Member | null; onOpenChange: (open: boolean) => void }) {
  const { src, onError } = useMemberPhoto(member?.imageValue);
  return (
    <Dialog open={member !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="pr-8">
          <DialogTitle className="truncate">{member?.fullName ?? "Member"}</DialogTitle>
          <DialogDescription className="truncate">{member ? memberContactText(member.contact) : "Member photo"}</DialogDescription>
        </DialogHeader>
        <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
          {src ? (
            // A private file served by the API with the session cookie. A plain img sends that cookie.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`Photo of ${member?.fullName ?? "member"}`} width={448} height={448} className="size-full object-contain" onError={onError} />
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
