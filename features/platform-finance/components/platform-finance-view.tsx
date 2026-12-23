"use client";

import { useMemo, useState } from "react";
import { FinanceKpis } from "@/features/platform-finance/components/finance-kpis";
import { defaultFinanceFilters, gymOptions, type FinanceFilters } from "@/features/platform-finance/lib/finance-model";
import { FinanceToolbar } from "@/features/platform-finance/components/finance-toolbar";
import { PlatformPayments } from "@/features/platform-finance/components/platform-payments";
import { PlatformReportSection } from "@/features/platform-finance/components/platform-report";
import { PlatformSettlements } from "@/features/platform-finance/components/platform-settlements";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";
import { currentLocalMonthRange, financeRangeError } from "@/lib/finance-range";
import { useCollectedPlatformPayments } from "@/features/platform-finance/api/platform-finance.hooks";

export function PlatformFinanceView() {
  const { can } = usePermissions();
  const [initial] = useState(() => defaultFinanceFilters(currentLocalMonthRange()));
  const [draft, setDraft] = useState<FinanceFilters>(initial);
  const [applied, setApplied] = useState<FinanceFilters>(initial);
  const [error, setError] = useState<string | null>(null);
  const allowed = can(PERMISSIONS.MANAGE_PLATFORM_FINANCE);

  const gymChoices = useCollectedPlatformPayments(applied.status, applied.from, applied.to, allowed);
  const gyms = useMemo(() => gymOptions(gymChoices.data?.payments ?? []), [gymChoices.data]);

  if (!allowed) {
    return <ForbiddenBlock />;
  }

  function onApply() {
    const next = financeRangeError(draft.from, draft.to);
    setError(next);
    if (!next) {
      setApplied(draft);
    }
  }

  function onReset() {
    setDraft(initial);
    setApplied(initial);
    setError(null);
  }

  return (
    <div className="space-y-8">
      <FinanceKpis from={applied.from} to={applied.to} />
      <FinanceToolbar
        draft={draft}
        onChange={setDraft}
        gyms={gyms}
        error={error}
        onApply={onApply}
        onReset={onReset}
      />
      <PlatformPayments filters={applied} />
      <PlatformSettlements />
      <PlatformReportSection initialRange={{ from: initial.from, to: initial.to }} />
    </div>
  );
}
