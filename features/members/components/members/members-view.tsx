"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MemberDialog } from "@/features/members/components/members/member-dialog";
import { hasAnyMemberCapability, memberCapabilities } from "@/lib/session/member-capabilities";
import { MemberImportDialog } from "@/features/members/components/members/member-import-dialog";
import {
  ACCOUNT_LIST_FILTERS,
  MEMBER_LIST_FILTERS,
  memberListQuery,
  parseAccountFilter,
  parseMemberFilter,
  type AccountListFilter,
  type MemberListFilter,
} from "@/features/members/lib/member-filter";
import { MembersGate } from "@/features/members/components/members/members-gate";
import { MembersTable } from "@/features/members/components/members/members-table";
import { MemberStatusCards } from "@/features/members/components/members/member-status-cards";
import { EmptyBlock, ForbiddenBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PERMISSIONS } from "@/constants/permissions";
import { exportMembers } from "@/features/members/api/members.fetchers";
import { getErrorMessage } from "@/lib/api/client";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import type { Member } from "@/features/members/types/member";

/** Reads `?status=`, so it must render inside a Suspense boundary. */
export function MembersView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { can } = usePermissions();
  const currentUser = useCurrentUser();
  const filter = parseMemberFilter(searchParams.get("status"));
  const account = parseAccountFilter(searchParams.get("accountStatus"));
  const paramTag = searchParams.get("tag") ?? "";
  const paramQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(paramQuery);
  const [tag, setTag] = useState(paramTag);
  const [trackedQuery, setTrackedQuery] = useState(`${paramQuery}|${paramTag}`);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Member | null>(null);

  function openDialog(member: Member | null) {
    setEditing(member);
    setDialogOpen(true);
  }

  const tracked = `${paramQuery}|${paramTag}`;
  if (tracked !== trackedQuery) {
    setTrackedQuery(tracked);
    setQuery(paramQuery);
    setTag(paramTag);
  }

  function writeList(nextFilter: MemberListFilter, nextQuery: string, nextAccount: AccountListFilter, nextTag: string) {
    router.replace(`${pathname}${memberListQuery(nextFilter, nextQuery, nextAccount, nextTag)}`, { scroll: false });
  }

  function changeFilter(value: unknown) {
    writeList(parseMemberFilter(typeof value === "string" ? value : null), query, account, tag);
  }

  function changeAccount(value: unknown) {
    writeList(filter, query, parseAccountFilter(typeof value === "string" ? value : null), tag);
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
            <MemberStatusCards selected={filter} />
            <div className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-2">
                    <Label id="member-filter-label">Status</Label>
                    <Select items={MEMBER_LIST_FILTERS} value={filter} onValueChange={changeFilter}>
                      <SelectTrigger className="h-9 w-full data-[size=default]:h-9" aria-labelledby="member-filter-label">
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
                      placeholder="Name or contact"
                      onChange={(event) => setQuery(event.target.value)}
                      onBlur={() => writeList(filter, query, account, tag)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          writeList(filter, query, account, tag);
                        }
                      }}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label id="account-filter-label">Account</Label>
                    <Select items={ACCOUNT_LIST_FILTERS} value={account} onValueChange={changeAccount}>
                      <SelectTrigger className="h-9 w-full data-[size=default]:h-9" aria-labelledby="account-filter-label">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ACCOUNT_LIST_FILTERS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="member-tag-filter">Tag</Label>
                    <Input
                      id="member-tag-filter"
                      value={tag}
                      placeholder="Any tag"
                      onChange={(event) => setTag(event.target.value)}
                      onBlur={() => writeList(filter, query, account, tag)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          writeList(filter, query, account, tag);
                        }
                      }}
                      className="h-9"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="invisible hidden lg:block" aria-hidden="true">Actions</Label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9"
                      onClick={() => {
                        setExportError(null);
                        void exportMembers(account === "all" ? undefined : account).catch((error: unknown) => {
                          setExportError(getErrorMessage(error));
                        });
                      }}
                    >
                      Export CSV
                    </Button>
                    {capabilities.create ? (
                      <>
                        <Button type="button" variant="outline" className="h-9" onClick={() => setImportOpen(true)}>
                          Import
                        </Button>
                        <Button type="button" className="h-9" onClick={() => openDialog(null)}>
                          Add member
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
            {exportError ? <p className="text-sm text-destructive" role="alert">{exportError}</p> : null}
            <MembersTable
              filter={filter}
              query={query}
              account={account}
              tag={tag}
              capabilities={capabilities}
              onEdit={openDialog}
            />
          </div>
        ) : (
          <EmptyBlock
            title="Viewing is turned off for this account."
            action={
              capabilities.create ? (
                <div className="flex gap-2">
                  <Button type="button" variant="outline" className="h-9" onClick={() => setImportOpen(true)}>
                    Import
                  </Button>
                  <Button type="button" className="h-9" onClick={() => openDialog(null)}>
                    Add member
                  </Button>
                </div>
              ) : undefined
            }
          />
        )}
      </MembersGate>
      <MemberDialog open={dialogOpen} member={editing} onOpenChange={setDialogOpen} />
      <MemberImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </>
  );
}
