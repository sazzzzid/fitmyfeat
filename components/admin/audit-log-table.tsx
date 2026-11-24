"use client";

import { useQuery } from "@tanstack/react-query";
import { auditActionLabel, formatAuditDetail } from "@/components/admin/audit-detail";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getAuditLog } from "@/lib/api/audit-log";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDateTime } from "@/lib/format";
import type { AuditScope } from "@/types/audit-log";

export function AuditLogTable({ scope }: { scope: AuditScope }) {
  const log = useQuery({
    queryKey: queryKeys.auditLogList(scope),
    queryFn: () => getAuditLog(scope),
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
      ) : null}
    </QueryResult>
  );
}
