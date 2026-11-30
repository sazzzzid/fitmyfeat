"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ALL_ORGANIZATIONS, STATUS_FILTERS, organizationStatusLabel } from "@/components/admin/organization-actions";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock, ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES, organizationPath } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { listOrganizations } from "@/lib/api/organizations";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDate } from "@/lib/format";

const VERIFIED_FILTERS = [
  { value: ALL_ORGANIZATIONS, label: "Verified and not verified" },
  { value: "true", label: "Verified" },
  { value: "false", label: "Not verified" },
] as const;

export function OrganizationList() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>(ALL_ORGANIZATIONS);
  const [verified, setVerified] = useState<string>(ALL_ORGANIZATIONS);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const list = useInfiniteQuery({
    queryKey: queryKeys.organizationList(search, status, verified),
    queryFn: ({ pageParam }) =>
      listOrganizations(
        {
          q: search,
          status: status === ALL_ORGANIZATIONS ? undefined : status,
          verified: verified === ALL_ORGANIZATIONS ? undefined : verified,
        },
        pageParam,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: allowed,
  });
  const organizations = list.data?.pages.flatMap((page) => page.organizations) ?? [];

  return (
    <>
      <PageHeader
        title="Organizations"
        description="Gyms on the platform. Archived gyms stay hidden until that status is selected."
        actions={
          allowed ? (
            <Link href={ROUTES.adminOrganizationNew} className={cn(buttonVariants())}>
              Create organization
            </Link>
          ) : null
        }
      />
      {user.isPending ? <LoadingBlock /> : null}
      {user.data && !allowed ? <ForbiddenBlock /> : null}
      {allowed ? (
        <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_14rem]">
          <div className="space-y-2">
            <Label htmlFor="organization-search">Search</Label>
            <Input
              id="organization-search"
              value={query}
              placeholder="Gym name or owner email"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <ChoiceSelect id="organization-status" label="Status" value={status} items={STATUS_FILTERS} onChange={setStatus} />
          <ChoiceSelect
            id="organization-verified"
            label="Verified"
            value={verified}
            items={VERIFIED_FILTERS}
            onChange={setVerified}
          />
        </div>
      ) : null}
      {allowed && list.isPending ? <LoadingBlock /> : null}
      {allowed && list.isError && isStatus(list.error, 403) ? <ForbiddenBlock /> : null}
      {allowed && list.isError && !isStatus(list.error, 403) ? (
        <ErrorBlock message={getErrorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : null}
      {allowed && !list.isError && list.data && organizations.length === 0 ? <EmptyBlock title="No organizations." /> : null}
      {allowed && !list.isError && organizations.length > 0 ? (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Owner email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((organization) => (
                <TableRow key={organization.id}>
                  <TableCell>
                    <Link href={organizationPath(organization.id)} className="font-medium hover:underline">
                      {organization.gymName && organization.gymName.length > 0 ? organization.gymName : "Unnamed gym"}
                    </Link>
                  </TableCell>
                  <TableCell>{organization.ownerEmail}</TableCell>
                  <TableCell>{organizationStatusLabel(organization.status)}</TableCell>
                  <TableCell>{organization.verifiedAt ? "Verified" : "Not verified"}</TableCell>
                  <TableCell>{organization.submittedAt ? formatDate(organization.submittedAt) : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {list.hasNextPage ? (
            <Button type="button" variant="outline" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              {list.isFetchingNextPage ? "Loading" : "Load more"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
