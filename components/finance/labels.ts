import type { ChargeStatus, IncomeAction, LedgerEntry } from "@/types/finance";
import type { PaymentMethod } from "@/types/payment";

const CHARGE_STATUS_LABEL: Record<ChargeStatus, string> = {
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export function chargeStatusLabel(status: ChargeStatus): string {
  return CHARGE_STATUS_LABEL[status];
}

const INCOME_ACTION_LABEL: Record<IncomeAction, string> = {
  assign: "Assign",
  renew: "Renew",
  switch: "Switch",
};

export function incomeActionLabel(action: IncomeAction): string {
  return INCOME_ACTION_LABEL[action];
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
};

export function paymentMethodLabel(method: PaymentMethod): string {
  return METHOD_LABEL[method];
}

export function ledgerKindLabel(kind: LedgerEntry["kind"]): string {
  return kind === "income" ? "Income" : "Expense";
}

export function gymTitle(name: string): string {
  return name.trim().length > 0 ? name : "Unnamed gym";
}
