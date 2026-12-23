import { apiClient } from "@/lib/api/client";
import type { OnboardingGym, OnboardingPipeline } from "@/features/saas-onboarding/types/saas-onboarding";

export async function getOnboarding(complete?: "true" | "false"): Promise<OnboardingPipeline> {
  const response = await apiClient.get<OnboardingPipeline>("/onboarding", {
    params: complete ? { complete } : undefined,
  });
  return response.data;
}

export async function getOnboardingGym(gymId: string): Promise<OnboardingGym> {
  const response = await apiClient.get<OnboardingGym>(`/onboarding/${encodeURIComponent(gymId)}`);
  return response.data;
}
