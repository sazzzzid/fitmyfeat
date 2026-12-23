"use client";

import { useQuery } from "@tanstack/react-query";
import { useGymIncome } from "@/features/gym-finance";
import { gymOverviewQuery } from "@/features/owner-dashboard/api/owner-dashboard.queries";

export function useGymOverview(enabled: boolean) {
  return useQuery({ ...gymOverviewQuery(), enabled });
}

/** Only for a Gym Owner with `manage_gym_finance`. Used to count membership events, never to show amounts. */
export function useMembershipPayments(enabled: boolean) {
  return useGymIncome(enabled);
}
