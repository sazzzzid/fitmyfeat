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
    label: "Attendance",
    href: ROUTES.ownerAttendance,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Membership management",
    href: ROUTES.ownerMemberships,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Finance",
    href: ROUTES.ownerFinance,
    permissions: [PERMISSIONS.MANAGE_GYM_FINANCE],
  },
  {
    label: "Classes",
    href: ROUTES.ownerClasses,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Workout & Diet",
    href: ROUTES.ownerWorkouts,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Feedback & Support",
    href: ROUTES.ownerSupport,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Leads & CRM",
    href: ROUTES.ownerLeads,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Communications",
    href: ROUTES.ownerCommunications,
    permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
  },
  {
    label: "Marketing",
    href: ROUTES.ownerMarketing,
    permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
  },
  {
    label: "Staff & Trainers",
    href: ROUTES.ownerStaff,
    permissions: [PERMISSIONS.MANAGE_STAFF],
  },
  {
    label: "Reports & Analytics",
    href: ROUTES.ownerReports,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Membership Plans",
    href: ROUTES.ownerMembershipProducts,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
  },
  {
    label: "Inventory & Equipment",
    href: ROUTES.ownerInventory,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP],
  },
  {
    label: "Website Management",
    href: ROUTES.ownerWebsite,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP],
  },
  {
    label: "Member App",
    href: ROUTES.ownerMemberApp,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP],
  },
  {
    label: "Gym Settings",
    href: ROUTES.ownerConfiguration,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP],
  },
  {
    label: "Subscription",
    href: ROUTES.ownerSubscription,
    permissions: [PERMISSIONS.MANAGE_GYM_SUBSCRIPTION, PERMISSIONS.VIEW_PLANS],
  },
  {
    label: "Audit log",
    href: ROUTES.ownerAuditLog,
    permissions: [PERMISSIONS.MANAGE_STAFF],
  },
  {
    label: "Profile",
    href: ROUTES.ownerProfile,
    permissions: [PERMISSIONS.MANAGE_OWNER_PROFILE, PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM],
  },
] as const satisfies readonly NavItem[];

export const SUPER_ADMIN_NAVIGATION = [
  {
    label: "Overview",
    href: ROUTES.admin,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Organizations",
    href: ROUTES.adminOrganizations,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Users & Owners",
    href: ROUTES.adminOwners,
    permissions: [PERMISSIONS.MANAGE_USERS],
  },
  {
    label: "SaaS Plans",
    href: ROUTES.adminPlans,
    permissions: [PERMISSIONS.MANAGE_PLANS],
  },
  {
    label: "Feature Management",
    href: ROUTES.adminModules,
    permissions: [PERMISSIONS.MANAGE_PLANS],
  },
  {
    label: "Subscriptions",
    href: ROUTES.adminSubscriptions,
    permissions: [PERMISSIONS.MANAGE_SUBSCRIPTIONS],
  },
  {
    label: "Domains & Websites",
    href: ROUTES.adminWebsite,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Roles & Permissions",
    href: ROUTES.adminPlatformRoles,
    permissions: [PERMISSIONS.MANAGE_ROLES],
  },
  {
    label: "Platform Settings",
    href: ROUTES.adminPlatformSettings,
    permissions: [PERMISSIONS.MANAGE_ROLES],
  },
  {
    label: "Technical Monitoring",
    href: ROUTES.adminTechnicalOperations,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Support Center",
    href: ROUTES.adminSupport,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Audit Logs",
    href: ROUTES.adminSecurityAudit,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
] as const satisfies readonly NavItem[];

export const ADMIN_NAVIGATION = [
  {
    label: "Dashboard",
    href: ROUTES.admin,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Operations",
    href: ROUTES.adminOperations,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Technical operations",
    href: ROUTES.adminTechnicalOperations,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Audit & security",
    href: ROUTES.adminSecurityAudit,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    label: "Pending Gyms",
    href: ROUTES.adminPendingGyms,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Organizations",
    href: ROUTES.adminOrganizations,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "SaaS onboarding",
    href: ROUTES.adminOnboarding,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Website",
    href: ROUTES.adminWebsite,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Support",
    href: ROUTES.adminSupport,
    permissions: [PERMISSIONS.REVIEW_GYMS],
  },
  {
    label: "Users",
    href: ROUTES.adminUsers,
    permissions: [PERMISSIONS.MANAGE_USERS],
  },
  {
    label: "Gym owners",
    href: ROUTES.adminOwners,
    permissions: [PERMISSIONS.MANAGE_USERS],
  },
  {
    label: "Plans",
    href: ROUTES.adminPlans,
    permissions: [PERMISSIONS.MANAGE_PLANS],
  },
  {
    label: "Modules",
    href: ROUTES.adminModules,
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
    label: "Platform roles",
    href: ROUTES.adminPlatformRoles,
    permissions: [PERMISSIONS.MANAGE_ROLES],
  },
  {
    label: "Platform configuration",
    href: ROUTES.adminPlatformSettings,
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
