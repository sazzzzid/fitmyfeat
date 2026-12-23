import { memberListQuery } from "@/features/members";
import { ROUTES } from "@/constants/routes";
import type { GymOverviewActivity, GymOverviewNotificationKind } from "@/features/owner-dashboard/types/gym-overview";

export function distributionLabel(productName: string | null): string {
  return productName ?? "No membership";
}

export function memberScreenHref(fullName: string): string {
  return `${ROUTES.ownerMembers}${memberListQuery("current", fullName)}`;
}

export function notificationLabel(kind: GymOverviewNotificationKind): string {
  if (kind === "new_registrations") {
    return "New registrations";
  }
  return "Expiring memberships";
}

export function activityTitle(activity: GymOverviewActivity): string {
  if (activity.kind === "member_registered") {
    return activity.label ?? "Member registered";
  }
  if (activity.kind === "membership_payment") {
    return paymentActionLabel(activity.action);
  }
  return activity.action;
}

export function activityDetail(activity: GymOverviewActivity): string | null {
  if (activity.kind === "audit") {
    return activity.actorEmail ?? null;
  }
  if (activity.kind === "member_registered") {
    return "Registered";
  }
  return null;
}

function paymentActionLabel(action: string): string {
  if (action === "assign") {
    return "Membership assigned";
  }
  if (action === "renew") {
    return "Membership renewed";
  }
  if (action === "switch") {
    return "Membership switched";
  }
  return action;
}
