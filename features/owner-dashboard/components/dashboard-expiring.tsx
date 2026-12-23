"use client";

import Link from "next/link";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { DashboardCard } from "@/components/layout/dashboard-card";
import { useMemberList } from "@/features/members";
import { expiringRows, expiryLabel } from "@/features/owner-dashboard/components/dashboard-summary";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { usePermissions } from "@/lib/session/use-permissions";

const ROW_LIMIT = 5;
const EXPIRING_HREF = `${ROUTES.ownerMembers}?status=expiring`;

export function ExpiringSoon() {
  const { can } = usePermissions();
  const expiring = useMemberList("expiring");
  const now = new Date();
  const rows = expiring.data ? expiringRows(expiring.data.members, ROW_LIMIT) : [];

  return (
    <DashboardCard
      title="Expiring soon"
      className="lg:col-span-2"
      action={
        <Link href={EXPIRING_HREF} className="text-sm underline-offset-4 hover:underline">
          View all →
        </Link>
      }
    >
      <QueryResult
        isLoading={expiring.isLoading}
        isError={expiring.isError}
        error={expiring.error}
        onRetry={() => void expiring.refetch()}
      >
        {expiring.data && rows.length === 0 ? (
          <EmptyBlock title="No memberships expire in the next 7 days." />
        ) : expiring.data ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="h-14">
                  <TableCell className="font-medium">{row.fullName}</TableCell>
                  <TableCell>{row.planName}</TableCell>
                  <TableCell className="tabular-nums">{expiryLabel(row.endsAt, now)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-4 text-sm">
                      <Link
                        href={`${EXPIRING_HREF}&q=${encodeURIComponent(row.fullName)}`}
                        className="underline-offset-4 hover:underline"
                      >
                        View
                      </Link>
                      {can(PERMISSIONS.MANAGE_COMMUNICATIONS) ? (
                        <Link href={ROUTES.ownerCommunications} className="underline-offset-4 hover:underline">
                          Remind
                        </Link>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </QueryResult>
    </DashboardCard>
  );
}
