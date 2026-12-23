import { formatCount } from "@/lib/format";
import type { OutstandingMember } from "@/types/finance";

export const OUTSTANDING_SORTS = [
  { value: "unpaid", label: "Largest unpaid" },
  { value: "unpaidAsc", label: "Smallest unpaid" },
  { value: "name", label: "Name" },
  { value: "due", label: "Due date" },
] as const;

export type OutstandingSort = (typeof OUTSTANDING_SORTS)[number]["value"];

export function parseOutstandingSort(value: unknown): OutstandingSort {
  const match = OUTSTANDING_SORTS.find((item) => item.value === value);
  return match ? match.value : "unpaid";
}

/** The server returns the largest unpaid amount first. Every other sort needs the whole list. */
export function sortNeedsAllPages(sort: OutstandingSort): boolean {
  return sort !== "unpaid";
}

/** Keeps the first row for each member, in the order given. */
export function uniqueOutstanding(members: readonly OutstandingMember[]): OutstandingMember[] {
  const seen = new Set<string>();
  return members.filter((member) => {
    if (seen.has(member.memberId)) {
      return false;
    }
    seen.add(member.memberId);
    return true;
  });
}

const byName = (left: OutstandingMember, right: OutstandingMember) =>
  left.fullName.localeCompare(right.fullName, undefined, { sensitivity: "accent" });

const COMPARE: Record<Exclude<OutstandingSort, "unpaid">, (left: OutstandingMember, right: OutstandingMember) => number> = {
  unpaidAsc: (left, right) => left.unpaidAmount - right.unpaidAmount,
  name: byName,
  // `dueOn` is YYYY-MM-DD, so text order is date order. Null is handled before this runs.
  due: (left, right) => (left.dueOn ?? "").localeCompare(right.dueOn ?? ""),
};

/**
 * Duplicates by `memberId` are removed. `unpaid` keeps the server order. Every other sort puts rows with
 * no due date last, then compares names without case, and breaks ties by member id so the order is stable.
 * Name search is sent to the API as `q`.
 */
export function sortOutstanding(
  members: readonly OutstandingMember[],
  sort: OutstandingSort,
): OutstandingMember[] {
  const rows = uniqueOutstanding(members);
  if (sort === "unpaid") {
    return rows;
  }
  const compare = COMPARE[sort];
  return rows.sort(
    (left, right) =>
      Number(left.dueOn === null) - Number(right.dueOn === null) ||
      compare(left, right) ||
      byName(left, right) ||
      left.memberId.localeCompare(right.memberId),
  );
}

/** The API has no member count, so a list with more pages to load reads "100+ members". */
export function loadedMembersLabel(count: number, hasMore: boolean): string {
  if (hasMore) {
    return `${formatCount(count)}+ members`;
  }
  return count === 1 ? "1 member" : `${formatCount(count)} members`;
}

/** Share of the tallest bar, with a floor so a small amount stays visible. */
export function barShare(value: number, peak: number): number {
  if (peak <= 0 || value === 0) {
    return 0;
  }
  return Math.max(8, Math.round((Math.abs(value) / peak) * 100));
}
