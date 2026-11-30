/** A plan limit. `null` means unlimited. `0` means none. */
export type PlanLimit = number | null;

export type BillingInterval = "monthly" | "quarterly" | "yearly";

/** Eligibility toggles. These are not separate products. */
export interface PlanFeatures {
  customDomain: boolean;
  memberApp: boolean;
  crm: boolean;
  analytics: boolean;
}

export interface Plan {
  code: string;
  name: string;
  priceMonthlyPaise: number;
  currency: "INR";
  trialDays: number;
  featureFlags: string[];
  features: PlanFeatures;
  maxMembers: PlanLimit;
  maxStaff: PlanLimit;
  maxBranches: PlanLimit;
  maxStorageBytes: PlanLimit;
  billingInterval: BillingInterval;
  isActive: boolean;
}

export interface PlansResponse {
  plans: Plan[];
}

/** POST /plans. `code` cannot change later. `features` sets the four eligibility toggles. */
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
  billingInterval?: BillingInterval;
  maxStorageBytes?: PlanLimit;
  features?: Partial<PlanFeatures>;
}

/** PATCH /plans/:code. Only changed fields. The backend rejects `code` in the body. */
export type UpdatePlanRequest = Partial<Omit<CreatePlanRequest, "code">>;
