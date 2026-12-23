import { queryOptions } from "@tanstack/react-query";
import { getGymMarketplaceReservations, getGymReservation } from "@/features/marketplace/reservations/api/reservations.fetchers";
import { reservationKeys } from "@/features/marketplace/reservations/api/reservations.keys";

export function gymMarketplaceReservationsQuery() {
  return queryOptions({
    queryKey: reservationKeys.gymMarketplaceReservations,
    queryFn: getGymMarketplaceReservations,
  });
}

export function gymReservationQuery(reservationId: string) {
  return queryOptions({
    queryKey: reservationKeys.gymReservation(reservationId),
    queryFn: () => getGymReservation(reservationId),
  });
}
