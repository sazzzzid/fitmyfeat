import { apiClient } from "@/lib/api/client";
import type {
  BalancePaymentRequest,
  CounterCard,
  HandoverRequest,
  PickupList,
  PickupReceipt,
  PickupSearch,
  PickupView,
} from "@/features/marketplace/pickups/types/marketplace-pickup";

const json = { headers: { "Content-Type": "application/json" } };

export async function getPickups(view: PickupView): Promise<PickupList> {
  const response = await apiClient.get<PickupList>("/gym-marketplace/pickups", { params: { view } });
  return response.data;
}

export async function searchPickups(query: { reservationNumber?: string; member?: string }): Promise<PickupSearch> {
  const response = await apiClient.get<PickupSearch>("/gym-marketplace/pickups/search", { params: query });
  return response.data;
}

export async function getCounter(reservationId: string): Promise<CounterCard> {
  const response = await apiClient.get<CounterCard>(`/gym-marketplace/reservations/${reservationId}/counter`);
  return response.data;
}

export async function recordBalancePayment(reservationId: string, body: BalancePaymentRequest): Promise<CounterCard> {
  const response = await apiClient.post<CounterCard>(
    `/gym-marketplace/reservations/${reservationId}/balance-payments`,
    body,
    json,
  );
  return response.data;
}

export async function recordBalanceAdjustment(
  reservationId: string,
  body: { adjustmentAmount: number; reason: string },
): Promise<CounterCard> {
  const response = await apiClient.post<CounterCard>(
    `/gym-marketplace/reservations/${reservationId}/balance-adjustment`,
    body,
    json,
  );
  return response.data;
}

export async function unreadyPickup(reservationId: string, reason: string): Promise<CounterCard> {
  const response = await apiClient.post<CounterCard>(
    `/gym-marketplace/reservations/${reservationId}/unready`,
    { reason },
    json,
  );
  return response.data;
}

export async function handoverPickup(reservationId: string, body: HandoverRequest): Promise<PickupReceipt> {
  const response = await apiClient.post<PickupReceipt>(
    `/gym-marketplace/reservations/${reservationId}/handover`,
    body,
    json,
  );
  return response.data;
}

export async function getPickupReceipt(reservationId: string): Promise<PickupReceipt> {
  const response = await apiClient.get<PickupReceipt>(`/gym-marketplace/reservations/${reservationId}/receipt`);
  return response.data;
}
