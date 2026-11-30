export type ModuleRollout = "general" | "beta";
export type ModuleEffect = "allow" | "deny" | "beta";
export type ModuleSource = "plan" | "exception" | "beta" | "none";

export interface PlanModuleGrant {
  code: string;
  enabled: boolean;
  usageLimit: number | null;
}

export interface PlatformModule {
  code: string;
  name: string;
  isActive: boolean;
  rollout: ModuleRollout;
  plans: PlanModuleGrant[];
}

export interface ModuleCatalog {
  modules: PlatformModule[];
}

export interface ModuleSettings {
  code: string;
  name: string;
  isActive: boolean;
  rollout: ModuleRollout;
}

export interface PlanModuleResult {
  code: string;
  enabled: boolean;
  usageLimit: number | null;
}

export interface OrganizationModuleException {
  effect: ModuleEffect;
  limitOverride: boolean;
  usageLimit: number | null;
}

export interface OrganizationModule {
  code: string;
  name: string;
  isActive: boolean;
  rollout: ModuleRollout;
  granted: boolean;
  usageLimit: number | null;
  source: ModuleSource;
  exception: OrganizationModuleException | null;
}

export interface OrganizationModuleAccess {
  plan: { code: string; name: string } | null;
  modules: OrganizationModule[];
}
