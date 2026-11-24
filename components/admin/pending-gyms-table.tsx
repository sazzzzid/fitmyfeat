"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActivateGymDialog } from "@/components/admin/activate-gym-dialog";
import { EmptyBlock, QueryResult } from "@/components/layout/page-states";
import { LogoTile } from "@/components/owner/gym-logo-tile";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPendingGyms } from "@/lib/api/gyms";
import { queryKeys } from "@/lib/api/query-keys";
import type { PendingGym } from "@/types/gym";

function cell(value: string | null): string {
  return value && value.length > 0 ? value : "Not set";
}

export function PendingGymsTable() {
  const [selected, setSelected] = useState<PendingGym | null>(null);
  const gyms = useQuery({ queryKey: queryKeys.pendingGyms, queryFn: getPendingGyms });

  return (
    <QueryResult
      isLoading={gyms.isLoading}
      isError={gyms.isError}
      error={gyms.error}
      onRetry={() => void gyms.refetch()}
    >
      {gyms.data && gyms.data.gyms.length === 0 ? (
        <EmptyBlock title="No pending gyms." />
      ) : gyms.data ? (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gym</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gyms.data.gyms.map((gym) => (
                <TableRow key={gym.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <LogoTile name={gym.gymName} logoValue={gym.logoValue} className="size-8 text-xs" />
                      {cell(gym.gymName)}
                    </div>
                  </TableCell>
                  <TableCell>{gym.ownerEmail}</TableCell>
                  <TableCell>{cell(gym.contact)}</TableCell>
                  <TableCell>{cell(gym.address)}</TableCell>
                  <TableCell className="text-right">
                    <Button type="button" onClick={() => setSelected(gym)}>
                      Activate
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ActivateGymDialog
            gym={selected}
            open={selected !== null}
            onOpenChange={(open) => {
              if (!open) {
                setSelected(null);
              }
            }}
          />
        </>
      ) : null}
    </QueryResult>
  );
}
