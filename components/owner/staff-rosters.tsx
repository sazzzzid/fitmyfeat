"use client";

import { useQuery } from "@tanstack/react-query";
import { staffTitleLabel } from "@/components/owner/staff-form-schema";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { getManagers, getReception, getTrainers } from "@/lib/api/staff";
import { queryKeys } from "@/lib/api/query-keys";
import type { StaffRosterMember } from "@/types/staff";

const ROSTERS = [
  { id: "trainers", label: "Trainers", queryKey: queryKeys.staffTrainers, queryFn: getTrainers },
  { id: "reception", label: "Receptionists", queryKey: queryKeys.staffReception, queryFn: getReception },
  { id: "managers", label: "Managers", queryKey: queryKeys.staffManagers, queryFn: getManagers },
] as const;

export function StaffRosters({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {ROSTERS.map((roster) => (
        <RosterCard key={roster.id} label={roster.label} queryKey={roster.queryKey} queryFn={roster.queryFn} selectedId={selectedId} onSelect={onSelect} />
      ))}
    </div>
  );
}

function RosterCard({
  label,
  queryKey,
  queryFn,
  selectedId,
  onSelect,
}: {
  label: string;
  queryKey: readonly string[];
  queryFn: () => Promise<{ staff: StaffRosterMember[] }>;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const roster = useQuery({ queryKey, queryFn, retry: false });
  return (
    <DashboardCard title={label}>
      <QueryResult isLoading={roster.isLoading} isError={roster.isError} error={roster.error} onRetry={() => void roster.refetch()}>
        {(roster.data?.staff.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">None yet.</p>
        ) : (
          <ul className="space-y-2">
            {roster.data?.staff.map((person) => (
              <li key={person.id}>
                <Button
                  type="button"
                  variant={person.id === selectedId ? "secondary" : "outline"}
                  className="h-auto w-full justify-start px-3 py-2 text-left"
                  onClick={() => onSelect(person.id)}
                >
                  <span className="block">
                    <span className="block font-medium">{person.fullName}</span>
                    <span className="block text-xs text-muted-foreground">
                      {staffTitleLabel(person.title)} · {person.template}
                      {person.disabled ? " · Disabled" : ""}
                      {person.phone ? ` · ${person.phone}` : ""}
                    </span>
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </QueryResult>
    </DashboardCard>
  );
}
