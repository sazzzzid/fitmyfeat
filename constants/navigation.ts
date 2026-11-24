import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";

export interface NavItem {
  label: string;
  href: string;
  permissions: readonly Permission[];
}

export const OWNER_NAVIGATION = [
  {
    label: "Dashboard",
    href: ROUTES.ownerDashboard,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM],
  },
  {
    label: "Members",
    href: ROUTES.ownerMembers,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Membership products",
    href: ROUTES.ownerMembershipProducts,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Finance",
    href: ROUTES.ownerFinance,
    permissions: [PERMISSIONS.MANAGE_GYM_FINANCE],
  },
  {
    label: "Communications",
    href: ROUTES.ownerCommunications,
    permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
  },
  {
    label: "Staff",
    href: ROUTES.ownerStaff,
    permissions: [PERMISSIONS.MANAGE_STAFF],
  },
  {
    label: "Audit log",
    href: ROUTES.ownerAuditLog,
    permissions: [PERMISSIONS.MANAGE_STAFF],
  },
  {
    label: "Subscription",
    href: ROUTES.ownerSubscription,
    permissions: [PERMISSIONS.MANAGE_GYM_SUBSCRIPTION],
  },
  {
    label: "Profile",
    href: ROUTES.ownerProfile,
    permissions: [PERMISSIONS.MANAGE_OWNER_PROFILE, PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM],
  },
] as const satisfies readonly NavItem[];

export const ADMIN_NAVIGATION = [
  {
    label: "Dashboard",
    href: ROUTES.admin,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Pending Gyms",
    href: ROUTES.adminPendingGyms,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Users",
    href: ROUTES.adminUsers,
    permissions: [PERMISSIONS.MANAGE_USERS],
  },
  {
    label: "Plans",
    href: ROUTES.adminPlans,
    permissions: [PERMISSIONS.MANAGE_PLANS],
  },
  {
    label: "Subscriptions",
    href: ROUTES.adminSubscriptions,
    permissions: [PERMISSIONS.MANAGE_SUBSCRIPTIONS],
  },
  {
    label: "Finance",
    href: ROUTES.adminFinance,
    permissions: [PERMISSIONS.MANAGE_PLATFORM_FINANCE],
  },
  {
    label: "Communications",
    href: ROUTES.adminCommunications,
    permissions: [PERMISSIONS.MANAGE_MESSAGE_TEMPLATES],
  },
  {
    label: "Roles",
    href: ROUTES.adminRoles,
    permissions: [PERMISSIONS.MANAGE_ROLES],
  },
  {
    label: "Role templates",
    href: ROUTES.adminRoleTemplates,
    permissions: [PERMISSIONS.MANAGE_ROLES],
  },
  {
    label: "Audit log",
    href: ROUTES.adminAuditLog,
    permissions: [PERMISSIONS.MANAGE_ROLES],
  },
] as const satisfies readonly NavItem[];
