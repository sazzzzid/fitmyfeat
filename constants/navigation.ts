import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";

export interface NavChild {
  label: string;
  href: string;
}

export interface NavItem {
  label: string;
  href: string;
  permissions: readonly Permission[];
  /** Shown beside an owner item with the same label. The two marketplace consoles are different. */
  distinct?: boolean;
  /** Sidebar heading. Consecutive items with the same section are grouped under it. */
  section?: string;
  children?: readonly NavChild[];
}

export const OWNER_NAVIGATION = [
  {
    label: "Dashboard",
    href: ROUTES.ownerDashboard,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM],
    section: "Overview",
  },
  {
    label: "Members",
    href: ROUTES.ownerMembers,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Gym Operations",
  },
  {
    label: "Join",
    href: ROUTES.ownerJoin,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Gym Operations",
  },
  {
    label: "Attendance",
    href: ROUTES.ownerAttendance,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Gym Operations",
  },
  {
    label: "Membership Management",
    href: ROUTES.ownerMemberships,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Gym Operations",
  },
  {
    label: "Leads & CRM",
    href: ROUTES.ownerLeads,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Gym Operations",
  },
  {
    label: "Staff & Trainers",
    href: ROUTES.ownerStaff,
    permissions: [PERMISSIONS.MANAGE_STAFF],
    section: "Gym Operations",
  },
  {
    label: "Feedback & Support",
    href: ROUTES.ownerSupport,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Gym Operations",
  },
  {
    label: "Finance",
    href: ROUTES.ownerFinance,
    permissions: [PERMISSIONS.MANAGE_GYM_FINANCE],
    section: "Business Management",
  },
  {
    label: "Membership Plans",
    href: ROUTES.ownerMembershipProducts,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Business Management",
  },
  {
    label: "Marketplace",
    href: ROUTES.ownerMarketplace,
    permissions: [PERMISSIONS.MANAGE_GYM_MARKETPLACE],
    section: "Business Management",
    children: [
      { label: "Overview", href: ROUTES.ownerMarketplace },
      { label: "Products", href: ROUTES.ownerMarketplaceProducts },
      { label: "Inventory Management", href: ROUTES.ownerMarketplaceInventory },
      { label: "Reservations", href: ROUTES.ownerMarketplaceReservations },
      { label: "Payment Verification", href: ROUTES.ownerMarketplacePayments },
      { label: "Pickup Management", href: ROUTES.ownerMarketplacePickups },
      { label: "Product Requests", href: ROUTES.ownerMarketplaceRequests },
      { label: "Cancellations & Refunds", href: ROUTES.ownerMarketplaceCancellations },
      { label: "Customer Complaints", href: ROUTES.ownerMarketplaceComplaints },
      { label: "Payment Settings (UPI)", href: ROUTES.ownerMarketplaceSeller },
      { label: "Reports & Analytics", href: ROUTES.ownerMarketplaceReport },
      { label: "Notifications", href: ROUTES.ownerMarketplaceNotifications },
      { label: "Audit Log", href: ROUTES.ownerMarketplaceAudit },
      { label: "Marketplace Settings", href: ROUTES.ownerMarketplaceAddon },
    ],
  },
  {
    label: "Subscription",
    href: ROUTES.ownerSubscription,
    permissions: [PERMISSIONS.MANAGE_GYM_SUBSCRIPTION, PERMISSIONS.VIEW_PLANS],
    section: "Business Management",
  },
  {
    label: "Communications",
    href: ROUTES.ownerCommunications,
    permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
    section: "Growth & Engagement",
  },
  {
    label: "Marketing",
    href: ROUTES.ownerMarketing,
    permissions: [PERMISSIONS.MANAGE_COMMUNICATIONS],
    section: "Growth & Engagement",
  },
  {
    label: "Website Management",
    href: ROUTES.ownerWebsite,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP],
    section: "Growth & Engagement",
  },
  {
    label: "Reports & Analytics",
    href: ROUTES.ownerReports,
    permissions: [PERMISSIONS.MANAGE_MEMBERS],
    section: "Insights & Administration",
  },
  {
    label: "Gym Settings",
    href: ROUTES.ownerConfiguration,
    permissions: [PERMISSIONS.MANAGE_GYM_SETUP],
    section: "Insights & Administration",
  },
  {
    label: "Audit Log",
    href: ROUTES.ownerAuditLog,
    permissions: [PERMISSIONS.MANAGE_STAFF],
    section: "Insights & Administration",
  },
  {
    label: "Profile",
    href: ROUTES.ownerProfile,
    permissions: [PERMISSIONS.MANAGE_OWNER_PROFILE, PERMISSIONS.MANAGE_GYM_SETUP, PERMISSIONS.CREATE_GYM],
  },
] as const satisfies readonly NavItem[];

export const ADMIN_NAVIGATION = [
  { label: "Overview", href: ROUTES.admin, permissions: [PERMISSIONS.VIEW_DASHBOARD], section: "Overview" },
  { label: "Operations", href: ROUTES.adminOperations, permissions: [PERMISSIONS.VIEW_DASHBOARD], section: "Platform Operations" },
  {
    label: "Technical Monitoring",
    href: ROUTES.adminTechnicalOperations,
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
    section: "Platform Operations",
  },
  { label: "Organizations", href: ROUTES.adminOrganizations, permissions: [PERMISSIONS.REVIEW_GYMS], section: "Organization Management" },
  { label: "SaaS Onboarding", href: ROUTES.adminOnboarding, permissions: [PERMISSIONS.REVIEW_GYMS], section: "Organization Management" },
  { label: "Users & Owners", href: ROUTES.adminUsers, permissions: [PERMISSIONS.MANAGE_USERS], section: "Organization Management" },
  { label: "SaaS Plans", href: ROUTES.adminPlans, permissions: [PERMISSIONS.MANAGE_PLANS], section: "SaaS & Revenue" },
  { label: "Subscriptions", href: ROUTES.adminSubscriptions, permissions: [PERMISSIONS.MANAGE_SUBSCRIPTIONS], section: "SaaS & Revenue" },
  { label: "Finance", href: ROUTES.adminFinance, permissions: [PERMISSIONS.MANAGE_PLATFORM_FINANCE], section: "SaaS & Revenue" },
  { label: "Feature Management", href: ROUTES.adminModules, permissions: [PERMISSIONS.MANAGE_PLANS], section: "Platform Features" },
  {
    label: "Marketplace",
    href: ROUTES.adminMarketplace,
    permissions: [PERMISSIONS.MANAGE_MARKETPLACE],
    distinct: true,
    section: "Platform Features",
    children: [
      { label: "Overview", href: ROUTES.adminMarketplaceReport },
      { label: "Gym Access", href: ROUTES.adminMarketplaceGyms },
      { label: "Categories", href: ROUTES.adminMarketplaceCategories },
      { label: "Product Moderation", href: ROUTES.adminMarketplaceProducts },
      { label: "Payment Reviews", href: ROUTES.adminMarketplacePayments },
      { label: "Marketplace Policies", href: ROUTES.adminMarketplacePolicies },
      { label: "Complaints", href: ROUTES.adminMarketplaceComplaints },
      { label: "Add-on Management", href: ROUTES.adminMarketplaceAddon },
      { label: "Notifications", href: ROUTES.adminMarketplaceNotifications },
      { label: "History", href: ROUTES.adminMarketplaceHistory },
      { label: "Audit Log", href: ROUTES.adminMarketplaceAudit },
      { label: "Marketplace Settings", href: ROUTES.adminMarketplaceSettings },
    ],
  },
  { label: "Domains & Websites", href: ROUTES.adminWebsite, permissions: [PERMISSIONS.REVIEW_GYMS], section: "Growth & Communication" },
  {
    label: "Communications",
    href: ROUTES.adminCommunications,
    permissions: [PERMISSIONS.MANAGE_MESSAGE_TEMPLATES],
    section: "Growth & Communication",
  },
  { label: "Support Center", href: ROUTES.adminSupport, permissions: [PERMISSIONS.REVIEW_GYMS], section: "Growth & Communication" },
  { label: "Roles & Permissions", href: ROUTES.adminPlatformRoles, permissions: [PERMISSIONS.MANAGE_ROLES], section: "Administration & Security" },
  { label: "Role Templates", href: ROUTES.adminRoleTemplates, permissions: [PERMISSIONS.MANAGE_ROLES], section: "Administration & Security" },
  { label: "Platform Settings", href: ROUTES.adminPlatformSettings, permissions: [PERMISSIONS.MANAGE_ROLES], section: "Administration & Security" },
  {
    label: "Audit & Security",
    href: ROUTES.adminSecurityAudit,
    permissions: [PERMISSIONS.VIEW_DASHBOARD, PERMISSIONS.MANAGE_ROLES],
    section: "Administration & Security",
  },
] as const satisfies readonly NavItem[];
