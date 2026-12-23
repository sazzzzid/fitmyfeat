"use client";

import { useQuery } from "@tanstack/react-query";
import { onboardingGymQuery, onboardingQuery } from "@/features/saas-onboarding/api/saas-onboarding.queries";

export function useOnboarding(filter: string, params: { complete?: "true" | "false" } | { error: string }, enabled: boolean) {
  return useQuery({ ...onboardingQuery(filter, params), enabled });
}

export function useOnboardingGym(gymId: string) {
  return useQuery(onboardingGymQuery(gymId));
}
