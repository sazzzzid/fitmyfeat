export const ROUTES = {
  home: "/",
  login: "/sign-in",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  register: "/register",
  ownerDashboard: "/owner",
  ownerOverview: "/owner/overview",
  ownerConfiguration: "/owner/configuration",
  ownerWebsite: "/owner/website",
  ownerMemberApp: "/owner/member-app",
  ownerInventory: "/owner/inventory",
  ownerProfile: "/owner/profile",
  ownerSubscription: "/owner/subscription",
  ownerMembers: "/owner/members",
  ownerMembershipProducts: "/owner/membership-products",
  ownerMemberships: "/owner/memberships",
  ownerAttendance: "/owner/attendance",
  ownerWorkouts: "/owner/workouts",
  ownerLeads: "/owner/leads",
  ownerClasses: "/owner/classes",
  ownerReports: "/owner/reports",
  ownerSupport: "/owner/support",
  enquire: "/enquire",
  ownerStaff: "/owner/staff",
  ownerStaffManagement: "/owner/staff-management",
  ownerAuditLog: "/owner/audit-log",
  ownerFinance: "/owner/finance",
  ownerCommunications: "/owner/communications",
  ownerMarketing: "/owner/marketing",
  admin: "/admin",
  adminOperations: "/admin/operations",
  adminTechnicalOperations: "/admin/technical-operations",
  adminSecurityAudit: "/admin/audit-security",
  adminUsers: "/admin/users",
  adminOwners: "/admin/users/owners",
  adminOwnerNew: "/admin/users/owners/new",
  adminRoles: "/admin/roles",
  adminPlatformRoles: "/admin/platform-roles",
  adminPlatformSettings: "/admin/platform-settings",
  adminPendingGyms: "/admin/gyms/pending",
  adminOrganizations: "/admin/organizations",
  adminOnboarding: "/admin/onboarding",
  adminWebsite: "/admin/website",
  adminSupport: "/admin/support",
  adminOrganizationNew: "/admin/organizations/new",
  adminPlans: "/admin/plans",
  adminModules: "/admin/modules",
  adminSubscriptions: "/admin/subscriptions",
  adminFinance: "/admin/finance",
  adminCommunications: "/admin/communications",
  adminRoleTemplates: "/admin/role-templates",
  adminAuditLog: "/admin/audit-log",
  staffDisabled: "/staff-disabled",
} as const;

export function organizationPath(id: string): string {
  return `${ROUTES.adminOrganizations}/${id}`;
}

export function userPath(id: string): string {
  return `${ROUTES.adminUsers}/${id}`;
}

export function memberPath(id: string): string {
  return `${ROUTES.ownerMembers}/${id}`;
}
