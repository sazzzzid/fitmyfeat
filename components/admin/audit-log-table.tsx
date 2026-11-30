"use client";

import { useQuery } from "@tanstack/react-query";
import { Suspense } from "react";
import { auditActionLabel, formatAuditDetail } from "@/components/admin/audit-detail";
import { useListCursor } from "@/components/layout/list-cursor";
import { PageControls } from "@/components/layout/page-controls";
import { EmptyBlock, LoadingBlock, QueryResult } from "@/components/layout/page-states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAuditLog } from "@/lib/api/audit-log";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { AuditScope } from "@/types/audit-log";

export function AuditLogTable({ scope }: { scope: AuditScope }) {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <AuditLogBody scope={scope} />
    </Suspense>
  );
}

function AuditLogBody({ scope }: { scope: AuditScope }) {
  const { cursor, setCursor } = useListCursor();
  const log = useQuery({
    queryKey: queryKeys.auditLogList(scope, "", "", cursor),
    queryFn: () => getAuditLog(scope, undefined, cursor),
  });

  return (
    <QueryResult
      isLoading={log.isLoading}
      isError={log.isError}
      error={log.error}
      onRetry={() => void log.refetch()}
    >
      {log.data && log.data.entries.length === 0 ? (
        <EmptyBlock title="No audit entries yet." />
      ) : log.data ? (
        <>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Detail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {log.data.entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap">{formatDateTime(entry.createdAt)}</TableCell>
                <TableCell>{auditActionLabel(entry.action)}</TableCell>
                <TableCell>{entry.actorEmail}</TableCell>
                <TableCell className="max-w-md whitespace-normal">{formatAuditDetail(entry)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <PageControls
          cursor={cursor}
          nextCursor={log.data.nextCursor}
          onFirst={() => setCursor(null)}
          onNext={() => setCursor(log.data?.nextCursor ?? null)}
        />
        </>
      ) : null}
    </QueryResult>
  );
}
