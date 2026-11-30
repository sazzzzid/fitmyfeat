import type { ModuleSource } from "@/types/module";

/** Display order for the fixed catalog. Names still come from the API. */
export const MODULE_ORDER = [
  "owner_dashboard",
  "member_management",
  "attendance",
  "member_app",
  "gym_website",
  "trainer_portal",
  "crm",
  "whatsapp_automation",
  "advanced_analytics",
  "multi_branch",
] as const;

const MAX_USAGE = 2_147_483_647;

const SOURCE_LABEL: Record<ModuleSource, string> = {
  plan: "Plan",
  exception: "Exception",
  beta: "Beta",
  none: "None",
};

export function modulesInCatalogOrder<T extends { code: string }>(modules: readonly T[]): T[] {
  return [...modules].sort((left, right) => orderOf(left.code) - orderOf(right.code));
}

function orderOf(code: string): number {
  const index = MODULE_ORDER.indexOf(code as (typeof MODULE_ORDER)[number]);
  return index === -1 ? MODULE_ORDER.length : index;
}

export type PlanModuleBody = { enabled: false } | { enabled: true; usageLimit?: number };

/** An empty limit is omitted, which means unlimited. A whole number from 0 is a cap. */
export function planModuleBody(enabled: boolean, limitText: string): PlanModuleBody | { error: string } {
  if (!enabled) {
    return { enabled: false };
  }
  const text = limitText.trim();
  if (text.length === 0) {
    return { enabled: true };
  }
  if (!/^\d+$/.test(text) || Number(text) > MAX_USAGE) {
    return { error: "Module values are not valid" };
  }
  return { enabled: true, usageLimit: Number(text) };
}

export function sourceLabel(source: ModuleSource): string {
  return SOURCE_LABEL[source];
}

export function usageLimitLabel(limit: number | null): string {
  return limit === null ? "Unlimited" : String(limit);
}
