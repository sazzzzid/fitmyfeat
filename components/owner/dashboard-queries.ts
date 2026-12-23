"use client";

import { useGymIncome } from "@/features/gym-finance";

/** Only for a Gym Owner with `manage_gym_finance`. Used to count membership events, never to show amounts. */
export function useMembershipPayments(enabled: boolean) {
  return useGymIncome(enabled);
}
