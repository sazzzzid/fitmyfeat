import { MEMBER_FILTERS, type MemberFilter } from "@/types/member";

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

/**
 * Query string for the members page. `status` is omitted for the current list.
 * `q` is the trimmed search and is omitted when blank. It is not sent to the API.
 */
export function memberListQuery(filter: MemberListFilter, query: string): string {
  const params = new URLSearchParams();
  if (filter !== "current") {
    params.set("status", filter);
  }
  const trimmed = query.trim();
  if (trimmed.length > 0) {
    params.set("q", trimmed);
  }
  const value = params.toString();
  return value.length === 0 ? "" : `?${value}`;
}

/** Narrows the rows already loaded for the current status. It does not call the API. */
export function filterMembers<T extends { fullName: string; contact: string }>(
  members: readonly T[],
  query: string,
): readonly T[] {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) {
    return members;
  }
  return members.filter(
    (member) => member.fullName.toLowerCase().includes(needle) || member.contact.toLowerCase().includes(needle),
  );
}
