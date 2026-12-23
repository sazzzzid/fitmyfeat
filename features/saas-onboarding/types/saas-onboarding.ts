export type OnboardingStage =
  | "registration"
  | "organization"
  | "owner"
  | "plan"
  | "features"
  | "subdomain"
  | "login"
  | "setup"
  | "active";

export interface OnboardingStep {
  code: OnboardingStage;
  done: boolean;
}

export interface OnboardingGym {
  gymId: string;
  gymName: string | null;
  status: string;
  ownerEmail: string;
  planCode: string | null;
  subdomain: string | null;
  stage: OnboardingStage;
  complete: boolean;
  steps: OnboardingStep[];
}

export interface UnassignedOwner {
  userId: string;
  email: string;
  registeredAt: string;
  stage: OnboardingStage;
  complete: boolean;
  steps: OnboardingStep[];
}

export interface OnboardingPipeline {
  stages: OnboardingStage[];
  summary: { total: number; incomplete: number; active: number };
  gyms: OnboardingGym[];
  unassignedOwners: UnassignedOwner[];
}
