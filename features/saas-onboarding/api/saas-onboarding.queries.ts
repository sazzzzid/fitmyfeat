import { queryOptions } from "@tanstack/react-query";
import { getOnboarding, getOnboardingGym } from "@/features/saas-onboarding/api/saas-onboarding.fetchers";
import { saasOnboardingKeys } from "@/features/saas-onboarding/api/saas-onboarding.keys";

export function onboardingQuery(filter: string, params: { complete?: "true" | "false" } | { error: string }) {
  return queryOptions({
    queryKey: saasOnboardingKeys.saasOnboarding(filter),
    queryFn: () => getOnboarding("error" in params ? undefined : params.complete),
  });
}

export function onboardingGymQuery(gymId: string) {
  return queryOptions({
    queryKey: saasOnboardingKeys.saasOnboardingGym(gymId),
    queryFn: () => getOnboardingGym(gymId),
  });
}
