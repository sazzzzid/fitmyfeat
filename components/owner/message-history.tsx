"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { channelLabel, messageStatusLabel, triggerLabel } from "@/components/communications/labels";
import { DateRangeFields } from "@/components/finance/date-range-fields";
import { FinanceSection } from "@/components/finance/finance-section";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getGymMessages } from "@/lib/api/communications";
import { queryKeys } from "@/lib/api/query-keys";
import { currentLocalMonthRange, financeRangeError, type FinanceRange } from "@/lib/finance-range";
import { formatDateTime } from "@/lib/format";
import type { MessageStatus } from "@/types/communication";

const TONE: Record<MessageStatus, StatusTone> = {
  sent: "success",
  failed: "warning",
};

export function MessageHistorySection() {
  const [range, setRange] = useState<FinanceRange>(currentLocalMonthRange);
  const error = financeRangeError(range.from, range.to);
  const messages = useQuery({
    queryKey: queryKeys.gymMessagesRange(range.from, range.to),
    queryFn: () => getGymMessages(range.from, range.to),
    enabled: error === null,
  });

  return (
    <FinanceSection
      title="Messages"
      description="Newest first. The text is what was stored. Editing a template later does not change it."
    >
      <DateRangeFields idPrefix="gym-messages" range={range} onChange={setRange} error={error} />
      {error === null ? (
        <QueryResult
          isLoading={messages.isLoading}
          isError={messages.isError}
          error={messages.error}
          onRetry={() => void messages.refetch()}
        >
          {messages.data && messages.data.messages.length === 0 ? (
            <EmptyBlock title="No messages in this range." />
          ) : messages.data ? (
            <>
              <p className="text-sm text-muted-foreground">
                {messages.data.messages.length === 1 ? "1 message" : `${messages.data.messages.length} messages`}
              </p>
              <div className="overflow-hidden rounded-xl border border-border">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stored</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Text</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {messages.data.messages.map((message) => (
                  <TableRow key={message.id} className="h-14">
                    <TableCell className="tabular-nums">{formatDateTime(message.createdAt)}</TableCell>
                    <TableCell>{message.memberName}</TableCell>
                    <TableCell>{channelLabel(message.channel)}</TableCell>
                    <TableCell>{triggerLabel(message.trigger)}</TableCell>
                    <TableCell>
                      <StatusText label={messageStatusLabel(message.status)} tone={TONE[message.status]} />
                      {message.status === "failed" && message.failureReason ? (
                        <p className="mt-1 max-w-56 text-xs text-muted-foreground">{message.failureReason}</p>
                      ) : null}
                    </TableCell>
                    <TableCell className="max-w-md whitespace-normal">
                      <p className="line-clamp-2">{message.body}</p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              </Table>
              </div>
            </>
          ) : null}
        </QueryResult>
      ) : null}
    </FinanceSection>
  );
}
