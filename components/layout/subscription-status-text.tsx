import { StatusText, type StatusTone } from "@/components/layout/status-text";
import type { SubscriptionStatus } from "@/constants/permissions";

const LABEL: Record<SubscriptionStatus, string> = {
  trialing: "Trial",
  pending_payment: "Pending payment",
  active: "Active",
  failed: "Failed",
  expired: "Expired",
  suspended: "Suspended",
};

const TONE: Record<SubscriptionStatus, StatusTone> = {
  trialing: "info",
  pending_payment: "warning",
  active: "success",
  failed: "muted",
  expired: "muted",
  suspended: "warning",
};

export function subscriptionStatusLabel(status: SubscriptionStatus): string {
  return LABEL[status];
}

/** Shared by owner and admin views so a status looks the same everywhere. */
export function SubscriptionStatusText({ status }: { status: SubscriptionStatus }) {
  return <StatusText label={LABEL[status]} tone={TONE[status]} />;
}
