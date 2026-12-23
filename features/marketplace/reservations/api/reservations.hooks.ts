"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { cancelGymMarketplaceReservation, markReservationReady } from "@/features/marketplace/reservations/api/reservations.fetchers";
import { gymMarketplaceReservationsQuery, gymReservationQuery } from "@/features/marketplace/reservations/api/reservations.queries";

export function useGymMarketplaceReservations(enabled = true) {
  return useQuery({ ...gymMarketplaceReservationsQuery(), enabled });
}

export function useGymReservation(reservationId: string, enabled: boolean) {
  return useQuery({ ...gymReservationQuery(reservationId), enabled });
}

// Thin mutation hooks (Phase 0 decision). No invalidation inside: each screen's handler keeps its own
// pending state, toast and refresh, in its own order.

export function useMarkReservationReady() {
  return useMutation({ mutationFn: (reservationId: string) => markReservationReady(reservationId) });
}

export function useCancelReservation() {
  return useMutation({ mutationFn: (reservationId: string) => cancelGymMarketplaceReservation(reservationId) });
}
