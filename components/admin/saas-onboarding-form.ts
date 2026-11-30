import { ROUTES, organizationPath } from "@/constants/routes";
import type { OnboardingStage } from "@/types/saas-onboarding";

export const ONBOARDING_INVALID = "Onboarding values are not valid";

export const STAGE_MEANING: Record<OnboardingStage, string> = {
  registration: "The gym owner account exists.",
  organization: "A gym exists.",
  owner: "That gym has an owner.",
  plan: "A trialing, active, pending-payment, or suspended subscription exists.",
  features: "That plan has a module grant, or the gym has a module exception.",
  subdomain: "A subdomain label is stored. An inactive subdomain still counts as done.",
  login: "The owner has signed in successfully. The gym owner completes this.",
  setup: "The gym status is no longer setup in progress. The gym owner completes this.",
  active: "The gym status is active.",
};

export function onboardingParams(filter: string): { complete?: "true" | "false" } | { error: string } {
  if (filter === "all") {
    return {};
  }
  if (filter === "incomplete") {
    return { complete: "false" };
  }
  if (filter === "complete") {
    return { complete: "true" };
  }
  return { error: ONBOARDING_INVALID };
}

export function pipelineFinished(gym: { status: string; complete: boolean }): boolean {
  return gym.complete;
}

export function stageLinks(stage: OnboardingStage, gymId: string): Array<{ label: string; href: string }> {
  const organization = organizationPath(gymId);
  if (stage === "registration") {
    return [{ label: "Create a gym owner", href: ROUTES.adminOwnerNew }];
  }
  if (stage === "organization") {
    return [{ label: "Create an organization", href: ROUTES.adminOrganizationNew }];
  }
  if (stage === "owner") {
    return [{ label: "Assign an owner", href: organization }];
  }
  if (stage === "plan") {
    return [{ label: "Assign a plan", href: organization }];
  }
  if (stage === "features") {
    return [
      { label: "Plan module grants", href: ROUTES.adminModules },
      { label: "Gym module exceptions", href: organization },
    ];
  }
  if (stage === "subdomain") {
    return [{ label: "Set the subdomain", href: organization }];
  }
  if (stage === "active") {
    return [{ label: "Activate the organization", href: organization }];
  }
  return [];
}

export function gymStatusLabel(status: string): string {
  if (status === "setup_in_progress") {
    return "Setup in progress";
  }
  if (status === "pending") {
    return "Pending";
  }
  if (status === "active") {
    return "Active";
  }
  if (status === "inactive") {
    return "Inactive";
  }
  if (status === "suspended") {
    return "Suspended";
  }
  if (status === "archived") {
    return "Archived";
  }
  return status;
}
