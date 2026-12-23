import { formatCount } from "@/lib/format";
import type { OutstandingMember } from "@/features/gym-finance/types/finance";

export const OUTSTANDING_SORTS = [
  { value: "unpaid", label: "Unpaid" },
  { value: "name", label: "Name" },
] as const;

export type OutstandingSort = (typeof OUTSTANDING_SORTS)[number]["value"];

export function parseOutstandingSort(value: unknown): OutstandingSort {
  const match = OUTSTANDING_SORTS.find((item) => item.value === value);
  return match ? match.value : "unpaid";
}

/** Sort only. Name search is sent to the API as `q`. */
export function sortOutstanding(
  members: readonly OutstandingMember[],
  sort: OutstandingSort,
): OutstandingMember[] {
  return [...members].sort((left, right) => {
    if (sort === "name") {
      return left.fullName.localeCompare(right.fullName);
    }
    return right.unpaidAmount - left.unpaidAmount || left.fullName.localeCompare(right.fullName);
  });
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
