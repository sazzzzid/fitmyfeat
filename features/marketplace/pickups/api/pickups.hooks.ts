"use client";

import { useQuery } from "@tanstack/react-query";
import { counterQuery, pickupReceiptQuery, pickupsQuery, searchPickupsQuery } from "@/features/marketplace/pickups/api/pickups.queries";
import type { PickupView } from "@/features/marketplace/pickups/types/marketplace-pickup";

export function usePickups(view: PickupView) {
  return useQuery(pickupsQuery(view));
}

export function useSearchPickups(reservationNumber: string | undefined, member: string | undefined, enabled: boolean) {
  return useQuery({ ...searchPickupsQuery(reservationNumber, member), enabled });
}

export function useCounter(reservationId: string, enabled: boolean) {
  return useQuery({ ...counterQuery(reservationId), enabled });
}

export function usePickupReceipt(reservationId: string, enabled: boolean) {
  return useQuery({ ...pickupReceiptQuery(reservationId), enabled });
}
