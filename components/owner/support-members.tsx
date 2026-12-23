"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { memberCapabilities } from "@/lib/session/member-capabilities";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/lib/session/use-current-user";
import { collectMemberPages } from "@/lib/api/members";
import { queryKeys } from "@/lib/api/query-keys";

export function MemberChoice({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const user = useCurrentUser();
  const canView = user.data ? memberCapabilities(user.data).view : false;
  const members = useQuery({ queryKey: queryKeys.members, queryFn: () => collectMemberPages(), enabled: canView });
  if (!canView) {
    return (
      <div className="space-y-2">
        <Label>Member id</Label>
        <Input value={value} onChange={(event) => onChange(event.target.value)} />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <Label>Member</Label>
      <SupportSelect value={value} onChange={onChange}>
        <option value="">Choose</option>
        {members.data?.members.map((member) => <option key={member.id} value={member.id}>{member.fullName}</option>)}
      </SupportSelect>
    </div>
  );
}

export function SupportSelect({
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
