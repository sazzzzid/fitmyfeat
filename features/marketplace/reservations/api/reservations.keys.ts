import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const reservationKeys = {
  gymMarketplaceReservations: [...queryKeyRoots.gymMarketplace, "reservations"] as const,
  gymReservation: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "reservation", reservationId] as const,
};
