import { queryOptions } from "@tanstack/react-query";
import { getCounter, getPickupReceipt, getPickups, searchPickups } from "@/features/marketplace/pickups/api/pickups.fetchers";
import { pickupKeys } from "@/features/marketplace/pickups/api/pickups.keys";
import { searchParams } from "@/features/marketplace/pickups/lib/counter";
import type { PickupView } from "@/features/marketplace/pickups/types/marketplace-pickup";
import { isStatus } from "@/lib/api/client";

export function pickupsQuery(view: PickupView) {
  return queryOptions({
    queryKey: pickupKeys.pickups(view),
    queryFn: () => getPickups(view),
  });
}

export function searchPickupsQuery(reservationNumber: string | undefined, member: string | undefined) {
  return queryOptions({
    queryKey: pickupKeys.pickupSearch(reservationNumber ?? "", member ?? ""),
    queryFn: () => {
      const params = searchParams(reservationNumber ?? "", member ?? "");
      if ("error" in params) {
        return Promise.reject(new Error(params.error));
      }
      return searchPickups(params);
    },
  });
}

export function counterQuery(reservationId: string) {
  return queryOptions({
    queryKey: pickupKeys.counter(reservationId),
    queryFn: () => getCounter(reservationId),
  });
}

export function pickupReceiptQuery(reservationId: string) {
  return queryOptions({
    queryKey: pickupKeys.pickupReceipt(reservationId),
    queryFn: () => getPickupReceipt(reservationId),
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404),
  });
}
