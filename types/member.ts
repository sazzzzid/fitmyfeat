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

export const ACCOUNT_STATUSES = ["active", "inactive", "suspended"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export interface Member {
  id: string;
  fullName: string;
  contact: string;
  notes: string | null;
  /** `null` until the member is marked left. Left members are omitted from the default list. */
  leftAt: string | null;
  createdAt: string;
  /** Separate from membership status and from `leftAt`. */
  accountStatus: AccountStatus;
  tags: string[];
  branchId: string | null;
  /** Public path such as `/uploads/member-images/{id}.png`, or null when the member was imported. */
  imageValue: string | null;
  membership: Membership | null;
}

export interface MemberDocument {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  createdAt?: string;
}

export interface MemberNoteEntry {
  id: string;
  body: string;
  createdAt: string;
}

export interface MemberProfile extends Member {
  branch: { id: string; name: string } | null;
  documents: MemberDocument[];
  entries: MemberNoteEntry[];
}

export interface MemberHistoryEvent {
  kind: "registered" | "left" | "membership" | "status" | "note" | "document" | "transfer";
  label: string;
  createdAt: string;
}

export interface MemberImportRow {
  fullName: string;
  contact: string;
  notes?: string | null;
  tags?: string[];
}

export interface MembersResponse {
  members: Member[];
  nextCursor?: string | null;
}

export interface CreateMemberRequest {
  fullName: string;
  contact: string;
  notes?: string | null;
  tags?: string[];
  allowDuplicateContact?: boolean;
}

export interface UpdateMemberRequest {
  fullName?: string;
  contact?: string;
  notes?: string | null;
  tags?: string[];
}
