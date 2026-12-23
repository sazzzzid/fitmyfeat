"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getErrorMessage } from "@/lib/api/client";
import { getMarketplaceGyms, getMarketplaceHistory } from "@/lib/api/marketplace";
import { queryKeys } from "@/lib/api/query-keys";
import {
  formatMarketplaceTime,
  gymListName,
  historySubject,
  marketplaceActionLabel,
} from "@/features/marketplace/shared";

export function AdminMarketplaceHistory() {
  const [gymId, setGymId] = useState("");
  const gyms = useQuery({ queryKey: queryKeys.marketplaceGyms, queryFn: getMarketplaceGyms });
  const history = useQuery({
    queryKey: queryKeys.marketplaceHistory(gymId),
    queryFn: () => getMarketplaceHistory(gymId),
  });
  const options = [
    { value: "all", label: "All gyms" },
    ...(gyms.data?.gyms ?? []).map((gym) => ({ value: gym.gymId, label: gymListName(gym) })),
  ];

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <ChoiceSelect
          id="marketplace-history-gym"
          label="Gym"
          value={gymId.length > 0 ? gymId : "all"}
          items={options}
          onChange={(value) => setGymId(value === "all" ? "" : value)}
        />
      </div>
      {gyms.isError ? <ErrorBlock message={getErrorMessage(gyms.error)} onRetry={() => void gyms.refetch()} /> : null}
      {history.isPending ? <LoadingBlock /> : null}
      {history.isError ? <ErrorBlock message={getErrorMessage(history.error)} onRetry={() => void history.refetch()} /> : null}
      {history.data && history.data.entries.length === 0 ? <EmptyBlock title="No marketplace history." /> : null}
      {history.data && history.data.entries.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Gym</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.data.entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell>{formatMarketplaceTime(entry.createdAt)}</TableCell>
                <TableCell className="whitespace-normal">{historySubject(entry.gymId, gyms.data?.gyms ?? [])}</TableCell>
                <TableCell>{entry.actorEmail}</TableCell>
                <TableCell>{marketplaceActionLabel(entry.action)}</TableCell>
                <TableCell className="whitespace-normal">{entry.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </div>
  );
}
