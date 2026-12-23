import { memberMatchesSearch } from "@/features/members/lib/member-contact";
import { ACCOUNT_STATUSES, MEMBER_FILTERS, type AccountStatus, type MemberFilter } from "@/features/members/types/member";

/** `"current"` omits the query param. The other values are sent as `status`. */
export type MemberListFilter = "current" | MemberFilter;

export const MEMBER_LIST_FILTERS: { value: MemberListFilter; label: string }[] = [
  { value: "current", label: "Current" },
  { value: "active", label: "Active" },
  { value: "expiring", label: "Expiring in 7 days" },
  { value: "expired", label: "Expired" },
  { value: "frozen", label: "Frozen" },
  { value: "none", label: "No membership" },
  { value: "left", label: "Left" },
];

export function parseMemberFilter(value: string | null): MemberListFilter {
  if (value && (MEMBER_FILTERS as readonly string[]).includes(value)) {
    return value as MemberFilter;
  }
  return "current";
}

/** `undefined` means the request omits `status`. */
export function membersQueryStatus(filter: MemberListFilter): MemberFilter | undefined {
  return filter === "current" ? undefined : filter;
}

export type AccountListFilter = "all" | AccountStatus;

export const ACCOUNT_LIST_FILTERS: { value: AccountListFilter; label: string }[] = [
  { value: "all", label: "All accounts" },
  { value: "active", label: "Active account" },
  { value: "inactive", label: "Inactive account" },
  { value: "suspended", label: "Suspended account" },
];

export function parseAccountFilter(value: string | null): AccountListFilter {
  if (value && (ACCOUNT_STATUSES as readonly string[]).includes(value)) {
    return value as AccountStatus;
  }
  return "all";
}

/**
 * Query string for the members page. `status` is omitted for the current list.
 * `q` is the trimmed search and is omitted when blank. It is not sent to the API.
 */
export function memberListQuery(
  filter: MemberListFilter,
  query: string,
  account: AccountListFilter = "all",
  tag = "",
): string {
  const params = new URLSearchParams();
  if (filter !== "current") {
    params.set("status", filter);
  }
  const trimmed = query.trim();
  if (trimmed.length > 0) {
    params.set("q", trimmed);
  }
  if (account !== "all") {
    params.set("accountStatus", account);
  }
  const trimmedTag = tag.trim();
  if (trimmedTag.length > 0) {
    params.set("tag", trimmedTag);
  }
  const value = params.toString();
  return value.length === 0 ? "" : `?${value}`;
}

/** Narrows the rows already loaded for the current status. It does not call the API. */
export function filterMembers<T extends { fullName: string; contact: string | null }>(
  members: readonly T[],
  query: string,
): readonly T[] {
  const needle = query.trim();
  if (needle.length === 0) {
    return members;
  }
  return members.filter((member) => memberMatchesSearch(member, needle));
}
