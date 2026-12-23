"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { organizationStatusLabel } from "@/components/admin/organization-actions";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES, userPath } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { listGymOwners } from "@/lib/api/users";
import { cn } from "@/lib/utils";

export function OwnerList() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.MANAGE_USERS);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const { cursor, setCursor } = useListCursor();
  const seen = useRef(search);
  useEffect(() => {
    if (seen.current === search) {
      return;
    }
    seen.current = search;
    setCursor(null);
  }, [search, setCursor]);
  const list = useQuery({
    queryKey: queryKeys.ownerList(search, cursor),
    queryFn: () => listGymOwners(search, cursor || undefined),
    enabled: allowed,
  });
  const owners = list.data?.owners ?? [];

  return (
    <>
      {allowed ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Owner accounts. Creating an owner does not create a gym.</p>
          <Link href={ROUTES.adminOwnerNew} className={cn(buttonVariants())}>
            Create gym owner
          </Link>
        </div>
      ) : null}
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="mb-4 max-w-sm space-y-2">
          <Label htmlFor="owner-search">Search</Label>
          <Input
            id="owner-search"
            value={query}
            placeholder="Owner email"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      ) : null}
      {allowed && list.isPending ? <LoadingBlock /> : null}
      {allowed && list.isError && isStatus(list.error, 403) ? <ForbiddenBlock /> : null}
      {allowed && list.isError && !isStatus(list.error, 403) ? (
        <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : null}
      {allowed && !list.isError && list.data && owners.length === 0 ? <EmptyBlock title="No gym owners." /> : null}
      {allowed && !list.isError && owners.length > 0 ? (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Disabled</TableHead>
                <TableHead>Locked</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {owners.map((owner) => (
                <TableRow key={owner.id}>
                  <TableCell>
                    <Link href={userPath(owner.id)} className="font-medium hover:underline">
                      {owner.email}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {owner.organization
                      ? `${owner.organization.gymName && owner.organization.gymName.length > 0 ? owner.organization.gymName : "Unnamed gym"} · ${organizationStatusLabel(owner.organization.status)}`
                      : "—"}
                  </TableCell>
                  <TableCell>{owner.verifiedAt ? "Verified" : "Not verified"}</TableCell>
                  <TableCell>{owner.disabledAt ? "Disabled" : "Active"}</TableCell>
                  <TableCell>{owner.lockedAt ? "Locked" : "Not locked"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PageControls
            cursor={cursor}
            nextCursor={list.data?.nextCursor}
            onFirst={() => setCursor(null)}
            onNext={() => setCursor(list.data?.nextCursor ?? null)}
          />
        </div>
      ) : null}
    </>
  );
}
