export const MEMBERSHIP_STATUS = {
  ACTIVE: "active",
  FROZEN: "frozen",
  EXPIRED: "expired",
} as const;

/** Reported by the backend. `expired` is computed on read; the frontend never derives it. */
export type MembershipStatus = (typeof MEMBERSHIP_STATUS)[keyof typeof MEMBERSHIP_STATUS];

export const PAYMENT_METHODS = ["cash", "upi", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Sent on assign, renew, and switch. The API stores it and does not return it. */
export interface MembershipPayment {
  amountReceivedPaise: number;
  paidOn: string;
  method: PaymentMethod;
}

export interface AssignMembershipRequest extends MembershipPayment {
  productId: string;
}

/** Values accepted by `GET /members?status=`. Omitting the param is the current list. */
export const MEMBER_FILTERS = ["active", "expiring", "expired", "frozen", "none", "left"] as const;
export type MemberFilter = (typeof MEMBER_FILTERS)[number];

/** Snapshot values copied from the product at assign, renew, or switch, not the product's current values. */
export interface Membership {
  id: string;
  status: MembershipStatus;
  productId: string;
  productName: string;
  pricePaise: number;
  durationDays: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  frozenAt: string | null;
}

export interface Member {
  id: string;
  fullName: string;
  contact: string;
  notes: string | null;
  /** `null` until the member is marked left. Left members are omitted from the default list. */
  leftAt: string | null;
  createdAt: string;
  membership: Membership | null;
}

export interface MembersResponse {
  members: Member[];
  nextCursor?: string | null;
}

export interface CreateMemberRequest {
  fullName: string;
  contact: string;
  notes?: string | null;
  allowDuplicateContact?: boolean;
}

export interface UpdateMemberRequest {
  fullName?: string;
  contact?: string;
  notes?: string | null;
}
