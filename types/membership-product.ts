export const PLAN_INTERVALS = ["monthly", "quarterly", "yearly"] as const;
export type PlanInterval = (typeof PLAN_INTERVALS)[number];

export interface MembershipProduct {
  id: string;
  name: string;
  pricePaise: number;
  durationDays: number;
  planInterval: PlanInterval | null;
  benefits: string[];
  rules: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface MembershipProductsResponse {
  products: MembershipProduct[];
}

export interface CreateMembershipProductRequest {
  name: string;
  pricePaise: number;
  durationDays?: number;
  planInterval?: PlanInterval;
  benefits?: string[];
  rules?: string | null;
  isActive?: boolean;
}

export interface UpdateMembershipProductRequest {
  name?: string;
  pricePaise?: number;
  durationDays?: number;
  planInterval?: PlanInterval | null;
  benefits?: string[];
  rules?: string | null;
  isActive?: boolean;
}
