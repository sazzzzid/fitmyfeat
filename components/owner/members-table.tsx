"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AssignMembershipDialog, type MembershipSaleMode } from "@/components/owner/assign-membership-dialog";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { canEditMember, visibleMembershipActions, type MemberCapabilities } from "@/components/owner/member-capabilities";
import { membersQueryStatus, type MemberListFilter } from "@/components/owner/member-filter";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { membershipActions, type MembershipActionName } from "@/components/owner/membership-actions";
import {
  MembershipActionDialog,
  type MembershipConfirmAction,
} from "@/components/owner/membership-action-dialog";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getMembers } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDate, formatPaise } from "@/lib/format";
import type { Member, MembershipStatus } from "@/types/member";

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
  capabilities,
  onEdit,
}: {
  filter: MemberListFilter;
  query: string;
  capabilities: MemberCapabilities;
  onEdit: (member: Member) => void;
}) {
  const [search, setSearch] = useState(() => query.trim());
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const members = useQuery({
    queryKey: queryKeys.membersList(filter, search),
    queryFn: () => getMembers(membersQueryStatus(filter), search),
  });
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Membership</TableHead>
                <TableHead>Product</TableHead>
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
                    <TableCell className="font-medium">
                      {member.fullName}
                      {member.leftAt ? (
                        <span className="mt-0.5 block text-sm font-normal text-muted-foreground">
                          Left {formatDate(member.leftAt)}
                        </span>
                      ) : null}
                      {member.notes ? (
                        <span className="mt-0.5 block max-w-64 truncate text-sm font-normal text-muted-foreground">
                          {member.notes}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{member.contact}</TableCell>
                    <TableCell>
                      {membership ? (
                        <StatusText label={STATUS_LABEL[membership.status]} tone={STATUS_TONE[membership.status]} />
                      ) : (
                        <span className="text-sm text-muted-foreground">No membership</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {membership ? (
                        <span>
                          {membership.productName}
                          <span className="text-muted-foreground"> · {formatPaise(membership.pricePaise)}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{membership ? formatDate(membership.currentPeriodEnd) : "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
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
          <AssignMembershipDialog
            mode={sale?.mode ?? "assign"}
            member={sale?.member ?? null}
            open={sale !== null}
            onOpenChange={(open) => {
              if (!open) {
                setSale(null);
              }
            }}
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
          />
        </>
      ) : null}
    </QueryResult>
  );
}
