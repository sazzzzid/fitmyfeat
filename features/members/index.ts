// Public surface of the members feature: members, memberships and membership products.
// Other features, legacy domain folders and app/ import only from here.

// Screens and gates
export { MembersGate } from "@/features/members/components/members/members-gate";
export { MembersView } from "@/features/members/components/members/members-view";
export { MemberProfileScreen } from "@/features/members/components/members/member-profile";
export { MemberDialog } from "@/features/members/components/members/member-dialog";
export { MemberStatusCards } from "@/features/members/components/members/member-status-cards";
export { MembershipManagement } from "@/features/members/components/memberships/membership-management";
export { RemindMemberDialog } from "@/features/members/components/memberships/remind-member-dialog";
export { ProductDialog } from "@/features/members/components/membership-products/product-dialog";
export { ProductsList } from "@/features/members/components/membership-products/products-list";

// Shared states for screens that read member-gated data
export { MemberQueryResult } from "@/features/members/components/members/member-query";
export { MemberGymBlocked } from "@/features/members/components/members/member-gym-blocked";
export { isGymFeatureDisabled, isMemberGymBlocked } from "@/features/members/components/members/member-access";

// Data
export {
  useAllMembers,
  useMemberList,
  useMembershipProducts,
  useMemberSummary,
  useReservationMembers,
} from "@/features/members/api/members.hooks";

// Helpers
export { memberContactText } from "@/features/members/lib/member-contact";
export { memberListQuery, type MemberListFilter } from "@/features/members/lib/member-filter";
export { todayPaidOn } from "@/features/members/schemas/membership-payment-schema";

// Types
export type { Member } from "@/features/members/types/member";
export type { MembershipProduct } from "@/features/members/types/membership-product";
