"use client";

import { useQuery } from "@tanstack/react-query";
import { collectGymIncome } from "@/lib/api/finance";
import { queryKeys } from "@/lib/api/query-keys";

/** Only for a Gym Owner with `manage_gym_finance`. Used to count membership events, never to show amounts. */
export function useMembershipPayments(enabled: boolean) {
  return useQuery({ queryKey: queryKeys.gymIncome, queryFn: () => collectGymIncome(), enabled });
}
