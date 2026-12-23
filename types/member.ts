export const MEMBERSHIP_STATUS = {
  ACTIVE: "active",
  EXPIRING_SOON: "expiringSoon",
  FROZEN: "frozen",
  EXPIRED: "expired",
} as const;

/** Reported by the backend. `expiringSoon` and `expired` are computed on read; the frontend never derives them. */
export type MembershipStatus = (typeof MEMBERSHIP_STATUS)[keyof typeof MEMBERSHIP_STATUS];

export const PAYMENT_METHODS = ["cash", "upi", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Sent on assign, renew, and switch. Rupees, not paise. `1000` is ₹1,000. */
export interface MembershipPayment {
  amountReceived: number;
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
  /** Rupees. `1000` is ₹1,000. Up to two decimal places. */
  price: number;
  durationDays: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  frozenAt: string | null;
}

export const ACCOUNT_STATUSES = ["active", "inactive", "suspended"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** Exact values accepted by create, import, and update. `null` is only a stored value from before this field existed. */
export const MEMBER_GENDERS = ["male", "female", "other"] as const;
export type MemberGender = (typeof MEMBER_GENDERS)[number];

export interface Member {
  id: string;
  /** Exactly four digits from `0001` to `9999`, including leading zeros. Unique only inside this gym. Set by the server. Not accepted on create, import, or update. */
  memberCode: string;
  fullName: string;
  /** `null` when the number was not stored, usually because another member already uses it. */
  contact: string | null;
  /** `null` only for members created before gender was stored. Never send `null` to clear it. */
  gender: MemberGender | null;
  notes: string | null;
  /** `null` until the member is marked left. Left members are omitted from the default list. */
  leftAt: string | null;
  createdAt: string;
  /** Separate from membership status and from `leftAt`. */
  accountStatus: AccountStatus;
  tags: string[];
  branchId: string | null;
  /**
   * Private, versioned API path such as `/members/{id}/image?v=0123456789ab`, served only with the session
   * cookie. Null when the member was imported without a photo.
   */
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
  gender: MemberGender;
  notes?: string | null;
  tags?: string[];
}

export interface MembersResponse {
  members: Member[];
  nextCursor?: string | null;
}

/** Counts from `GET /members/summary`. `active` does not include `expiringSoon`. `total` excludes `left`. */
export interface MemberSummary {
  total: number;
  active: number;
  expiringSoon: number;
  expired: number;
  frozen: number;
  none: number;
  left: number;
}

export interface CreateMemberRequest {
  fullName: string;
  contact: string;
  gender: MemberGender;
  notes?: string | null;
  tags?: string[];
  allowDuplicateContact?: boolean;
}

export interface UpdateMemberRequest {
  fullName?: string;
  contact?: string;
  notes?: string | null;
  tags?: string[];
  /** Omitted when unchanged. `null` is not sent and does not clear a stored gender. */
  gender?: MemberGender;
}
