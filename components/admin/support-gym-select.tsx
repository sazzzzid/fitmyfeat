"use client";

import { useQuery } from "@tanstack/react-query";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { listOrganizations } from "@/lib/api/organizations";
import { queryKeys } from "@/lib/api/query-keys";

export function useSupportGyms(includeAll = false) {
  const organizations = useQuery({
    queryKey: queryKeys.organizationList("", "", ""),
    queryFn: () => listOrganizations({}),
  });
  const items = [
    ...(includeAll ? [{ value: "all", label: "All gyms" }] : []),
    ...(organizations.data?.organizations ?? []).map((gym) => ({
      value: gym.id,
      label: gym.gymName ?? gym.id,
    })),
  ];
  return items.length > 0 ? items : [{ value: "none", label: "No gyms" }];
}

export function chosenGym(items: readonly { value: string }[], value: string): string {
  return items.some((item) => item.value === value) ? value : (items[0]?.value ?? "none");
}

export function SupportGymSelect({
  id,
  label,
  value,
  items,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  items: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return <ChoiceSelect id={id} label={label} value={value} items={items} onChange={onChange} />;
}
