"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ALL_ORGANIZATIONS, STATUS_FILTERS, organizationStatusLabel } from "@/components/admin/organization-actions";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyBlock, ErrorBlock, ForbiddenBlock, LoadingBlock } from "@/components/layout/page-states";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES, organizationPath } from "@/constants/routes";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { usePermissions } from "@/lib/session/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { changeOrganizationStatus, listOrganizations } from "@/lib/api/organizations";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDate } from "@/lib/format";
import { ORGANIZATION_STATUSES, type OrganizationListItem } from "@/types/organization";

const VERIFIED_FILTERS = [
  { value: ALL_ORGANIZATIONS, label: "Verified and not verified" },
  { value: "true", label: "Verified" },
  { value: "false", label: "Not verified" },
] as const;

export function parseOrganizationStatus(value: string | null): string {
  return value && (ORGANIZATION_STATUSES as readonly string[]).includes(value) ? value : ALL_ORGANIZATIONS;
}

export function OrganizationList() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <OrganizationListBody />
    </Suspense>
  );
}

function OrganizationListBody() {
  const user = useCurrentUser();
  const { can } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const allowed = user.data !== undefined && can(PERMISSIONS.REVIEW_GYMS);
  const status = parseOrganizationStatus(searchParams.get("status"));
  const { cursor, setCursor } = useListCursor();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [verified, setVerified] = useState<string>(ALL_ORGANIZATIONS);
  const [activating, setActivating] = useState<OrganizationListItem | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const filterKey = `${search}|${verified}`;
  const seen = useRef(filterKey);
  useEffect(() => {
    if (seen.current === filterKey) {
      return;
    }
    seen.current = filterKey;
    setCursor(null);
  }, [filterKey, setCursor]);

  function changeStatus(next: string) {
    const params = new URLSearchParams(searchParams);
    params.delete("cursor");
    if (next === ALL_ORGANIZATIONS) {
      params.delete("status");
    } else {
      params.set("status", next);
    }
    const value = params.toString();
    router.replace(value.length === 0 ? pathname : `${pathname}?${value}`, { scroll: false });
  }

  const list = useQuery({
    queryKey: queryKeys.organizationList(search, status, verified, cursor),
    queryFn: () =>
      listOrganizations(
        {
          q: search,
          status: status === ALL_ORGANIZATIONS ? undefined : status,
          verified: verified === ALL_ORGANIZATIONS ? undefined : verified,
        },
        cursor || undefined,
      ),
    enabled: allowed,
  });
  const organizations = list.data?.organizations ?? [];

  return (
    <>
      <PageHeader
        title="Organizations"
        description="Gyms on the platform. Pending gyms wait here for approval. Archived gyms stay hidden until that status is selected."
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
          <ChoiceSelect id="organization-status" label="Status" value={status} items={STATUS_FILTERS} onChange={changeStatus} />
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
      {allowed && !list.isError && list.data && organizations.length === 0 ? (
        <EmptyBlock title={status === "pending" ? "No gyms are waiting for approval." : "No organizations."} />
      ) : null}
      {allowed && !list.isError && organizations.length > 0 ? (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Gym code</TableHead>
                <TableHead>Owner email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Verified</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Action</TableHead>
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
                  <TableCell className="tabular-nums">{organization.gymCode}</TableCell>
                  <TableCell>{organization.ownerEmail}</TableCell>
                  <TableCell>{organizationStatusLabel(organization.status)}</TableCell>
                  <TableCell>{organization.verifiedAt ? "Verified" : "Not verified"}</TableCell>
                  <TableCell>{organization.submittedAt ? formatDate(organization.submittedAt) : "—"}</TableCell>
                  <TableCell className="text-right">
                    {organization.status === "pending" ? (
                      <Button type="button" onClick={() => setActivating(organization)}>
                        Activate
                      </Button>
                    ) : null}
                  </TableCell>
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
      <ActivateOrganizationDialog
        key={activating?.id ?? "closed"}
        organization={activating}
        onOpenChange={(open) => {
          if (!open) {
            setActivating(null);
          }
        }}
      />
    </>
  );
}

function ActivateOrganizationDialog({
  organization,
  onOpenChange,
}: {
  organization: OrganizationListItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const name = organization?.gymName && organization.gymName.length > 0 ? organization.gymName : "Unnamed gym";

  return (
    <AlertDialog open={organization !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Activate this gym?</AlertDialogTitle>
          <AlertDialogDescription>{name} will be marked active.</AlertDialogDescription>
        </AlertDialogHeader>
        {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            disabled={!organization || pending}
            onClick={() => {
              if (!organization) {
                return;
              }
              setPending(true);
              setMessage(null);
              void changeOrganizationStatus(organization.id, "activate")
                .then(async () => {
                  await queryClient.invalidateQueries({ queryKey: queryKeys.organizations });
                  await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
                  toast.add({ title: "Gym activated", type: "success" });
                  onOpenChange(false);
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            {pending ? "Activating" : "Activate gym"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
