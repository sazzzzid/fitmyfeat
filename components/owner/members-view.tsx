"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MemberDialog } from "@/components/owner/member-dialog";
import { hasAnyMemberCapability, memberCapabilities } from "@/components/owner/member-capabilities";
import { MEMBER_LIST_FILTERS, memberListQuery, parseMemberFilter, type MemberListFilter } from "@/components/owner/member-filter";
import { MembersGate } from "@/components/owner/members-gate";
import { MembersTable } from "@/components/owner/members-table";
import { EmptyBlock, ForbiddenBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PERMISSIONS } from "@/constants/permissions";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import type { Member } from "@/types/member";

/** Reads `?status=`, so it must render inside a Suspense boundary. */
export function MembersView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { can } = usePermissions();
  const currentUser = useCurrentUser();
  const filter = parseMemberFilter(searchParams.get("status"));
  const paramQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(paramQuery);
  const [trackedQuery, setTrackedQuery] = useState(paramQuery);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);

  function openDialog(member: Member | null) {
    setEditing(member);
    setDialogOpen(true);
  }

  if (paramQuery !== trackedQuery) {
    setTrackedQuery(paramQuery);
    setQuery(paramQuery);
  }

  function writeList(nextFilter: MemberListFilter, nextQuery: string) {
    router.replace(`${pathname}${memberListQuery(nextFilter, nextQuery)}`, { scroll: false });
  }

  function changeFilter(value: unknown) {
    writeList(parseMemberFilter(typeof value === "string" ? value : null), query);
  }

  if (!currentUser.data) {
    return null;
  }

  const capabilities = memberCapabilities(currentUser.data);
  if (!hasAnyMemberCapability(capabilities)) {
    return <ForbiddenBlock />;
  }

  return (
    <>
      <MembersGate canReadGym={can(PERMISSIONS.MANAGE_GYM_SETUP)}>
        {capabilities.view ? (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex items-center gap-3">
                  <Label id="member-filter-label" className="text-muted-foreground">
                    Status
                  </Label>
                  <Select items={MEMBER_LIST_FILTERS} value={filter} onValueChange={changeFilter}>
                    <SelectTrigger className="h-9 w-full min-w-44 sm:w-auto" aria-labelledby="member-filter-label">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEMBER_LIST_FILTERS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="member-search">Search</Label>
                  <Input
                    id="member-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onBlur={() => writeList(filter, query)}
                    className="h-9 sm:w-56"
                  />
                </div>
              </div>
              {capabilities.create ? (
                <Button type="button" className="h-9" onClick={() => openDialog(null)}>
                  Add member
                </Button>
              ) : null}
            </div>
            <MembersTable filter={filter} query={query} capabilities={capabilities} onEdit={openDialog} />
          </div>
        ) : (
          <EmptyBlock
            title="Viewing is turned off for this account."
            action={
              capabilities.create ? (
                <Button type="button" className="h-9" onClick={() => openDialog(null)}>
                  Add member
                </Button>
              ) : undefined
            }
          />
        )}
      </MembersGate>
      <MemberDialog open={dialogOpen} member={editing} onOpenChange={setDialogOpen} />
    </>
  );
}
