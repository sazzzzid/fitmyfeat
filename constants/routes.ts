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
  ownerProfile: "/owner/profile",
  ownerSubscription: "/owner/subscription",
  ownerMembers: "/owner/members",
  ownerJoin: "/owner/join",
  join: "/join",
  ownerMembershipProducts: "/owner/membership-products",
  ownerMemberships: "/owner/memberships",
  ownerAttendance: "/owner/attendance",
  ownerLeads: "/owner/leads",
  ownerReports: "/owner/reports",
  ownerSupport: "/owner/support",
  enquire: "/enquire",
  ownerStaff: "/owner/staff",
  ownerAuditLog: "/owner/audit-log",
  ownerFinance: "/owner/finance",
  ownerCommunications: "/owner/communications",
  ownerMarketing: "/owner/marketing",
  ownerMarketplace: "/owner/marketplace",
  ownerMarketplaceProducts: "/owner/marketplace/products",
  ownerMarketplaceReservations: "/owner/marketplace/reservations",
  ownerMarketplacePayments: "/owner/marketplace/payments",
  ownerMarketplacePickups: "/owner/marketplace/pickups",
  ownerMarketplaceRequests: "/owner/marketplace/requests",
  ownerMarketplaceCancellations: "/owner/marketplace/cancellations",
  ownerMarketplaceComplaints: "/owner/marketplace/complaints",
  ownerMarketplaceReport: "/owner/marketplace/report",
  ownerMarketplaceAudit: "/owner/marketplace/audit",
  ownerMarketplaceNotifications: "/owner/marketplace/notifications",
  ownerMarketplaceAddon: "/owner/marketplace/addon",
  ownerMarketplaceSeller: "/owner/marketplace/seller",
  ownerMarketplaceInventory: "/owner/marketplace/inventory",
  admin: "/admin",
  adminOperations: "/admin/operations",
  adminTechnicalOperations: "/admin/technical-operations",
  adminSecurityAudit: "/admin/audit-security",
  adminUsers: "/admin/users",
  adminOwners: "/admin/users/owners",
  adminOwnerNew: "/admin/users/owners/new",
  adminPlatformRoles: "/admin/platform-roles",
  adminPlatformSettings: "/admin/platform-settings",
  /** Organizations filtered to gyms waiting for approval. */
  adminPendingReview: "/admin/organizations?status=pending",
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
  adminMarketplace: "/admin/marketplace",
  adminMarketplaceSettings: "/admin/marketplace/settings",
  adminMarketplaceGyms: "/admin/marketplace/gyms",
  adminMarketplaceHistory: "/admin/marketplace/history",
  adminMarketplaceCategories: "/admin/marketplace/categories",
  adminMarketplaceAddon: "/admin/marketplace/addon",
  adminMarketplaceProducts: "/admin/marketplace/products",
  adminMarketplacePolicies: "/admin/marketplace/policies",
  adminMarketplaceComplaints: "/admin/marketplace/complaints",
  adminMarketplaceReport: "/admin/marketplace/report",
  adminMarketplaceAudit: "/admin/marketplace/audit",
  adminMarketplaceNotifications: "/admin/marketplace/notifications",
  adminMarketplacePayments: "/admin/marketplace/payments",
  adminRoleTemplates: "/admin/role-templates",
  staffDisabled: "/staff-disabled",
} as const;

/** Inventory Management with the branch stock editor open for one product. */
export function marketplaceBranchStockPath(productId: string): string {
  return `${ROUTES.ownerMarketplaceInventory}?branchStock=${encodeURIComponent(productId)}`;
}

export function organizationPath(id: string): string {
  return `${ROUTES.adminOrganizations}/${id}`;
}

export function userPath(id: string): string {
  return `${ROUTES.adminUsers}/${id}`;
}

export function marketplaceGymAddonPath(gymId: string): string {
  return `${ROUTES.adminMarketplaceGyms}/${gymId}/addon`;
}

export function memberPath(id: string): string {
  return `${ROUTES.ownerMembers}/${id}`;
}

export function marketplacePaymentPath(reservationId: string): string {
  return `${ROUTES.ownerMarketplacePayments}/${reservationId}`;
}

export function marketplacePickupPath(reservationId: string): string {
  return `${ROUTES.ownerMarketplacePickups}/${reservationId}`;
}

export function marketplaceRequestPath(requestId: string): string {
  return `${ROUTES.ownerMarketplaceRequests}/${requestId}`;
}

export function marketplaceCancellationPath(cancellationId: string): string {
  return `${ROUTES.ownerMarketplaceCancellations}/${cancellationId}`;
}

export function adminMarketplacePaymentPath(reservationId: string): string {
  return `${ROUTES.adminMarketplacePayments}/${reservationId}`;
}
