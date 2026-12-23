import { memberListQuery, type MemberListFilter } from "@/features/members/lib/member-filter";
import { ROUTES } from "@/constants/routes";
import type { MemberSummary } from "@/features/members/types/member";

export const MEMBER_SUMMARY_CARDS = [
  {
    field: "total",
    label: "Total members",
    filter: "current",
    detail: "Excludes members who have left",
  },
  {
    field: "active",
    label: "Active",
    filter: "active",
    detail: "More than 7 days remain",
  },
  {
    field: "expiringSoon",
    label: "Expiring soon",
    filter: "expiring",
    detail: "7 days or less remain",
  },
  {
    field: "expired",
    label: "Expired",
    filter: "expired",
    detail: "End date has passed",
  },
  {
    field: "frozen",
    label: "Frozen",
    filter: "frozen",
    detail: "Stays frozen even if the end date is close or past",
  },
  {
    field: "none",
    label: "No membership",
    filter: "none",
    detail: "No plan assigned",
  },
  {
    field: "left",
    label: "Left",
    filter: "left",
    detail: "Not included in the other cards",
  },
] as const satisfies readonly {
  field: keyof MemberSummary;
  label: string;
  filter: MemberListFilter;
  detail: string;
}[];

/** The list filter for a card. Expiring soon uses `expiring`, never `expiringSoon`. */
export function memberSummaryHref(filter: MemberListFilter): string {
  return `${ROUTES.ownerMembers}${memberListQuery(filter, "")}`;
}
