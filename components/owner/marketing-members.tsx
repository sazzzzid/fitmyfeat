"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { Label } from "@/components/ui/label";
import { getLoyalty } from "@/lib/api/marketing";
import { queryKeys } from "@/lib/api/query-keys";

export function MemberSelect({ value, onChange, label = "Member" }: { value: string; onChange: (value: string) => void; label?: string }) {
  const accounts = useQuery({ queryKey: queryKeys.marketingLoyalty, queryFn: getLoyalty, retry: false });
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <MarketingSelect value={value} onChange={onChange}>
        <option value="">Choose</option>
        {accounts.data?.accounts.map((account) => <option key={account.memberId} value={account.memberId}>{account.fullName}</option>)}
      </MarketingSelect>
    </div>
  );
}

export function MarketingSelect({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-0 pr-10 pl-2.5 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}
