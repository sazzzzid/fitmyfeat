export const ROLES = {
  SUPER_ADMIN: "Super_Admin",
  GYM_OWNER: "Gym_Owner",
  GYM_STAFF: "Gym_Staff",
} as const;

export const GYM_STATUS = {
  SETUP_IN_PROGRESS: "setup_in_progress",
  PENDING: "pending",
  ACTIVE: "active",
} as const;

export const PERMISSIONS = {
  VIEW_DASHBOARD: "view_dashboard",
  MANAGE_USERS: "manage_users",
  MANAGE_ROLES: "manage_roles",
  REVIEW_GYMS: "review_gyms",
  CREATE_GYM: "create_gym",
  MANAGE_OWNER_PROFILE: "manage_owner_profile",
  MANAGE_GYM_SETUP: "manage_gym_setup",
  VIEW_PLANS: "view_plans",
  MANAGE_PLANS: "manage_plans",
  MANAGE_SUBSCRIPTIONS: "manage_subscriptions",
  MANAGE_GYM_SUBSCRIPTION: "manage_gym_subscription",
  MANAGE_MEMBERS: "manage_members",
  MANAGE_STAFF: "manage_staff",
  MANAGE_PLATFORM_FINANCE: "manage_platform_finance",
  MANAGE_GYM_FINANCE: "manage_gym_finance",
  MANAGE_MESSAGE_TEMPLATES: "manage_message_templates",
  MANAGE_COMMUNICATIONS: "manage_communications",
  MANAGE_MARKETPLACE: "manage_marketplace",
  MANAGE_GYM_MARKETPLACE: "manage_gym_marketplace",
} as const;

/** Reported by the backend. Only `expired` is computed on read. `failed` is stored and terminal. */
export const SUBSCRIPTION_STATUS = {
  TRIALING: "trialing",
  PENDING_PAYMENT: "pending_payment",
  ACTIVE: "active",
  FAILED: "failed",
  EXPIRED: "expired",
  SUSPENDED: "suspended",
} as const;

export type RoleName = (typeof ROLES)[keyof typeof ROLES];
export type GymStatus = (typeof GYM_STATUS)[keyof typeof GYM_STATUS];
export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUS)[keyof typeof SUBSCRIPTION_STATUS];

/** These cannot be disabled on Super_Admin. The UI shows them locked. */
export const LOCKED_SUPER_ADMIN_PERMISSIONS = [
  PERMISSIONS.VIEW_DASHBOARD,
  PERMISSIONS.MANAGE_USERS,
  PERMISSIONS.MANAGE_ROLES,
  PERMISSIONS.REVIEW_GYMS,
  PERMISSIONS.MANAGE_PLANS,
  PERMISSIONS.MANAGE_SUBSCRIPTIONS,
  PERMISSIONS.MANAGE_PLATFORM_FINANCE,
  PERMISSIONS.MANAGE_MESSAGE_TEMPLATES,
] as const satisfies readonly Permission[];

export const PERMISSION_LIST = Object.values(PERMISSIONS);

export const SUBSCRIPTION_STATUS_LIST = Object.values(SUBSCRIPTION_STATUS);
