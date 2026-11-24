/** A plan limit. `null` means unlimited. */
export type PlanLimit = number | null;

export interface Plan {
  code: string;
  name: string;
  priceMonthlyPaise: number;
  currency: "INR";
  trialDays: number;
  featureFlags: string[];
  maxMembers: PlanLimit;
  maxStaff: PlanLimit;
  maxBranches: PlanLimit;
  isActive: boolean;
}

export interface PlansResponse {
  plans: Plan[];
}

/** POST /plans. Every field is required except `isActive`, which defaults to true. */
export interface CreatePlanRequest {
  code: string;
  name: string;
  priceMonthlyPaise: number;
  trialDays: number;
  featureFlags: string[];
  maxMembers: PlanLimit;
  maxStaff: PlanLimit;
  maxBranches: PlanLimit;
  isActive?: boolean;
}

/** PATCH /plans/:code. At least one field; the backend rejects `code` in the body. */
export type UpdatePlanRequest = Partial<Omit<CreatePlanRequest, "code">>;
