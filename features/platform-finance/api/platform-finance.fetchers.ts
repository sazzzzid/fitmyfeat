import { apiClient } from "@/lib/api/client";
import { collectPages, pageCursor, pageParams, parsePage } from "@/lib/api/pages";
import type {
  ChargeStatus,
  CreateSettlementRequest,
  PlatformCharge,
  PlatformPaymentsResponse,
  PlatformReport,
  Settlement,
  SettlementsResponse,
} from "@/features/platform-finance/types/platform-finance";

export interface PlatformPaymentQuery {
  status?: ChargeStatus;
  from?: string;
  to?: string;
  gymId?: string;
}

export async function getPlatformPayments(
  query: PlatformPaymentQuery = {},
  cursor?: string,
): Promise<PlatformPaymentsResponse> {
  const response = await apiClient.get<unknown>("/platform-finance/payments", {
    params: pageParams(
      { status: query.status, from: query.from, to: query.to, gymId: query.gymId },
      pageCursor(cursor),
    ),
  });
  const page = parsePage<PlatformCharge>(response.data, "payments");
  return { payments: page.items, nextCursor: page.nextCursor };
}

/** Every charge in the filter. The gym picker uses this. The payments table uses `getPlatformPayments`. */
export async function collectPlatformPayments(query: PlatformPaymentQuery = {}): Promise<PlatformPaymentsResponse> {
  const payments = await collectPages(async (cursor) => {
    const page = await getPlatformPayments(query, cursor);
    return { items: page.payments, nextCursor: page.nextCursor };
  });
  return { payments };
}

/** Refunds the full charge. There is no amount body, and the subscription end date is unchanged. */
export async function refundPlatformCharge(id: string): Promise<PlatformCharge> {
  const response = await apiClient.post<PlatformCharge>(
    `/platform-finance/payments/${encodeURIComponent(id)}/refund`,
  );
  return response.data;
}

/** Records a failed charge for a `pending_payment` subscription. There is no body. */
export async function markSubscriptionFailed(id: string): Promise<PlatformCharge> {
  const response = await apiClient.post<PlatformCharge>(
    `/platform-finance/subscriptions/${encodeURIComponent(id)}/fail`,
  );
  return response.data;
}

export async function getSettlements(): Promise<SettlementsResponse> {
  const response = await apiClient.get<SettlementsResponse>("/platform-finance/settlements");
  return response.data;
}

/** The server calculates the amount. One settlement per month. */
export async function createSettlement(month: string): Promise<Settlement> {
  const body: CreateSettlementRequest = { month };
  const response = await apiClient.post<Settlement>("/platform-finance/settlements", body);
  return response.data;
}

export async function getPlatformReport(from: string, to: string): Promise<PlatformReport> {
  const response = await apiClient.get<PlatformReport>("/platform-finance/report", {
    params: { from, to },
  });
  return response.data;
}
