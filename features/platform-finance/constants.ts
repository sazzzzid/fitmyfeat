import type { ChargeStatus } from "@/features/platform-finance/types/platform-finance";

const CHARGE_STATUS_LABEL: Record<ChargeStatus, string> = {
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export function chargeStatusLabel(status: ChargeStatus): string {
  return CHARGE_STATUS_LABEL[status];
}
