import { CheckIcon } from "lucide-react";
import { formatLimit, humanizeFlag } from "@/lib/format";
import type { PlanLimit } from "@/types/plan-limit";

/** Limits and features, shared by the current plan card and the plan cards so both read the same way. */
export function PlanDetails({
  maxMembers,
  maxStaff,
  maxBranches,
  featureFlags,
}: {
  maxMembers: PlanLimit;
  maxStaff: PlanLimit;
  maxBranches: PlanLimit;
  featureFlags: readonly string[];
}) {
  const limits = [
    { label: "Members", value: maxMembers },
    { label: "Staff", value: maxStaff },
    { label: "Branches", value: maxBranches },
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-3 gap-3">
        {limits.map((limit) => (
          <div key={limit.label} className="space-y-1">
            <dt className="text-xs text-muted-foreground">{limit.label}</dt>
            <dd className="text-sm font-medium tabular-nums">{formatLimit(limit.value)}</dd>
          </div>
        ))}
      </dl>
      {featureFlags.length > 0 ? (
        <ul className="space-y-1.5" aria-label="Features">
          {featureFlags.map((flag) => (
            <li key={flag} className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckIcon className="size-3.5 shrink-0 text-primary-strong" aria-hidden="true" />
              {humanizeFlag(flag)}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
