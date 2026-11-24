"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { FinanceKpis } from "@/components/admin/finance-kpis";
import {
  ALL_GYMS,
  defaultFinanceFilters,
  gymOptions,
  type FinanceFilters,
} from "@/components/admin/finance-model";
import { FinanceToolbar } from "@/components/admin/finance-toolbar";
import { PlatformPayments } from "@/components/admin/platform-payments";
import { PlatformReportSection } from "@/components/admin/platform-report";
import { PlatformSettlements } from "@/components/admin/platform-settlements";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getPlatformPayments } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";
import { currentLocalMonthRange, financeRangeError } from "@/lib/finance-range";

export function PlatformFinanceView() {
  const { can } = usePermissions();
  const [initial] = useState(() => defaultFinanceFilters(currentLocalMonthRange()));
  const [draft, setDraft] = useState<FinanceFilters>(initial);
  const [applied, setApplied] = useState<FinanceFilters>(initial);
  const [error, setError] = useState<string | null>(null);
  const allowed = can(PERMISSIONS.MANAGE_PLATFORM_FINANCE);

  const gymChoices = useQuery({
    queryKey: queryKeys.platformPayments(applied.status, applied.from, applied.to, ALL_GYMS),
    queryFn: () =>
      getPlatformPayments({
        status: applied.status === "all" ? undefined : applied.status,
        from: applied.from,
        to: applied.to,
      }),
    enabled: allowed,
  });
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
