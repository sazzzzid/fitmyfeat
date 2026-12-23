"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense, useEffect, useRef, useState } from "react";
import { canChangeUserRole } from "@/components/admin/assignable-roles";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, LoadingBlock, QueryResult } from "@/components/layout/page-states";
import { UserRoleDialog } from "@/components/admin/user-role-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { getUsers } from "@/lib/api/users";
import { queryKeys } from "@/lib/api/query-keys";
import type { UserAccount } from "@/types/user";

export function UsersTable() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <UsersTableBody />
    </Suspense>
  );
}

function UsersTableBody() {
  const { can } = usePermissions();
  const canAssignRoles = can(PERMISSIONS.MANAGE_ROLES);
  const [selected, setSelected] = useState<UserAccount | null>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const { cursor, setCursor } = useListCursor();
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const seenSearch = useRef(search);
  useEffect(() => {
    if (seenSearch.current === search) {
      return;
    }
    seenSearch.current = search;
    setCursor(null);
  }, [search, setCursor]);
  const users = useQuery({
    queryKey: queryKeys.usersList(search, cursor),
    queryFn: () => getUsers(search, cursor),
  });

  return (
    <QueryResult
      isLoading={users.isLoading}
      isError={users.isError}
      error={users.error}
      onRetry={() => void users.refetch()}
    >
      {users.data ? (
        <div className="mb-4 max-w-xs space-y-2">
          <Label htmlFor="user-search">Search</Label>
          <Input id="user-search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      ) : null}
      {users.data && users.data.users.length === 0 ? (
        <EmptyBlock title={search.length > 0 ? "No users match this search." : "No users found."} />
      ) : users.data ? (
        <>
          {canAssignRoles ? null : (
            <p className="text-sm text-muted-foreground">Role changes need the manage_roles permission.</p>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                {canAssignRoles ? <TableHead className="text-right">Action</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.data.users.map((user) => (
                <TableRow key={user.email}>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.role}</TableCell>
                  {canAssignRoles && canChangeUserRole(user.role) ? (
                    <TableCell className="text-right">
                      <Button type="button" variant="outline" onClick={() => setSelected(user)}>
                        Change role
                      </Button>
                    </TableCell>
                  ) : canAssignRoles ? (
                    <TableCell />
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PageControls
            cursor={cursor}
            nextCursor={users.data?.nextCursor}
            onFirst={() => setCursor(null)}
            onNext={() => setCursor(users.data?.nextCursor ?? null)}
          />
          {canAssignRoles ? (
            <UserRoleDialog
              key={selected?.email ?? "closed"}
              user={selected}
              open={selected !== null}
              onOpenChange={(open) => {
                if (!open) {
                  setSelected(null);
                }
              }}
              onSaved={() => setCursor(null)}
            />
          ) : null}
        </>
      ) : null}
    </QueryResult>
  );
}
