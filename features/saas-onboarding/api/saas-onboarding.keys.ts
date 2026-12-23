import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const saasOnboardingKeys = {
  saasOnboarding: (filter: string) => [...queryKeyRoots.saasOnboarding, filter] as const,
  saasOnboardingGym: (gymId: string) => [...queryKeyRoots.saasOnboarding, "gym", gymId] as const,
};
