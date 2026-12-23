"use client";

import { ALL_GYMS, type ChargeFilter, type FinanceFilters } from "@/features/platform-finance/lib/finance-model";
import { chargeStatusLabel } from "@/features/platform-finance/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHARGE_STATUSES } from "@/features/platform-finance/types/platform-finance";

const STATUS_OPTIONS: { value: ChargeFilter; label: string }[] = [
  { value: "all", label: "All" },
  ...CHARGE_STATUSES.map((status) => ({ value: status, label: chargeStatusLabel(status) })),
];

function parseStatus(value: unknown): ChargeFilter {
  if (typeof value === "string" && (CHARGE_STATUSES as readonly string[]).includes(value)) {
    return value as ChargeFilter;
  }
  return "all";
}

/** The one place finance filters live. Nothing applies until Apply is pressed. */
export function FinanceToolbar({
  draft,
  onChange,
  gyms,
  error,
  onApply,
  onReset,
}: {
  draft: FinanceFilters;
  onChange: (next: FinanceFilters) => void;
  gyms: readonly { value: string; label: string }[];
  error: string | null;
  onApply: () => void;
  onReset: () => void;
}) {
  return (
    <form
      aria-label="Finance filters"
      noValidate
      className="space-y-3 rounded-xl border border-border bg-card px-5 py-4"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="finance-from" className="text-xs text-muted-foreground">
            Date range
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="finance-from"
              type="date"
              autoComplete="off"
              aria-label="From date"
              className="h-9 w-full sm:w-40"
              value={draft.from}
              onChange={(event) => onChange({ ...draft, from: event.target.value })}
            />
            <span className="text-muted-foreground" aria-hidden="true">
              →
            </span>
            <Input
              id="finance-to"
              type="date"
              autoComplete="off"
              aria-label="To date"
              className="h-9 w-full sm:w-40"
              value={draft.to}
              onChange={(event) => onChange({ ...draft, to: event.target.value })}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label id="finance-status-label" className="text-xs text-muted-foreground">
            Status
          </Label>
          <Select
            items={STATUS_OPTIONS}
            value={draft.status}
            onValueChange={(value) => onChange({ ...draft, status: parseStatus(value) })}
          >
            <SelectTrigger className="h-9 w-full lg:w-40" aria-labelledby="finance-status-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label id="finance-gym-label" className="text-xs text-muted-foreground">
            Gym
          </Label>
          <Select
            items={gyms}
            value={draft.gymId}
            onValueChange={(value) => onChange({ ...draft, gymId: typeof value === "string" ? value : ALL_GYMS })}
          >
            <SelectTrigger className="h-9 w-full lg:w-52" aria-labelledby="finance-gym-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {gyms.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 lg:ml-auto">
          <Button type="submit" className="h-9 px-4">
            Apply filters
          </Button>
          <Button type="button" variant="outline" className="h-9 px-4" onClick={onReset}>
            Reset
          </Button>
        </div>
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          The date range sets the figures above and the payments below. Status and gym narrow the payments list.
        </p>
      )}
    </form>
  );
}
