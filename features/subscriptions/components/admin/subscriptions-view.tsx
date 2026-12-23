"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { parseStatusFilter, type SubscriptionFilter } from "@/features/subscriptions/lib/subscription-actions";
import { SubscriptionsTable } from "@/features/subscriptions/components/admin/subscriptions-table";
import { ForbiddenBlock } from "@/components/layout/page-states";
import { subscriptionStatusLabel } from "@/features/subscriptions/components/subscription-status-text";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PERMISSIONS, SUBSCRIPTION_STATUS_LIST } from "@/constants/permissions";
import { usePermissions } from "@/lib/session/use-permissions";

const FILTERS: { value: SubscriptionFilter; label: string }[] = [
  { value: "all", label: "All" },
  ...SUBSCRIPTION_STATUS_LIST.map((status) => ({ value: status, label: subscriptionStatusLabel(status) })),
];

/** Reads `?status=`, so it must render inside a Suspense boundary. */
export function SubscriptionsView() {
  const { can } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter = parseStatusFilter(searchParams.get("status"));
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  if (!can(PERMISSIONS.MANAGE_SUBSCRIPTIONS)) {
    return <ForbiddenBlock />;
  }

  function changeFilter(value: unknown) {
    const next = parseStatusFilter(typeof value === "string" ? value : null);
    router.replace(next === "all" ? pathname : `${pathname}?status=${next}`, { scroll: false });
  }

  return (
    <div className="space-y-4">
      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,18rem)_minmax(0,14rem)]">
        <div className="space-y-2">
          <Label htmlFor="subscription-search">Search</Label>
          <Input
            id="subscription-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 w-full"
          />
        </div>
        <div className="space-y-2">
          <Label id="subscription-filter-label">Status</Label>
          <Select items={FILTERS} value={filter} onValueChange={changeFilter}>
            <SelectTrigger className="h-9 w-full" aria-labelledby="subscription-filter-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTERS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <SubscriptionsTable filter={filter} query={search} />
    </div>
  );
}
