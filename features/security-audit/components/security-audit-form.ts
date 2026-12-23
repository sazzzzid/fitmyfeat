export const AUDIT_INVALID = "Audit values are not valid";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const AUDIT_CATEGORIES = [
  {
    value: "admin",
    label: "All actions",
    help: "Every audit row.",
  },
  {
    value: "platform",
    label: "Platform",
    help: "Rows that are not tied to a gym, including roles, permission groups, users, and session revocation.",
  },
  {
    value: "organization",
    label: "Organization",
    help: "Organization audit rows.",
  },
  {
    value: "permission",
    label: "Permissions",
    help: "Role and permission-group changes.",
  },
  {
    value: "tenant",
    label: "Tenant status",
    help: "Organization activated, deactivated, suspended, restored, and archived.",
  },
  {
    value: "subscription",
    label: "Subscriptions",
    help: "Subscription assigned, changed, suspended, and resumed. A change can be an upgrade, downgrade, or switch.",
  },
  {
    value: "support",
    label: "Support access",
    help: "Support opened, assigned, and notes. The note text stays on the ticket.",
  },
] as const;

export function auditLogQuery(category: string, gymId: string): { category?: string; gymId?: string } | { error: string } {
  if (gymId.length > 0 && !UUID.test(gymId)) {
    return { error: AUDIT_INVALID };
  }
  return {
    ...(category !== "admin" ? { category } : {}),
    ...(gymId.length > 0 ? { gymId } : {}),
  };
}

export function isResourceId(value: string): boolean {
  return UUID.test(value);
}
