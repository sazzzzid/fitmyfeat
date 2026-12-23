"use client";

import { useQuery } from "@tanstack/react-query";
import { adminComplaintsQuery, cancellationsQuery, complaintsQuery, productRequestQuery, productRequestsQuery } from "@/features/marketplace/support/api/support.queries";

export function useAdminComplaints() {
  return useQuery(adminComplaintsQuery());
}

export function useCancellations(status: string, enabled = true) {
  return useQuery({ ...cancellationsQuery(status), enabled });
}

export function useComplaints() {
  return useQuery(complaintsQuery());
}

export function useProductRequests(status: string, appliedMember: string) {
  return useQuery(productRequestsQuery(status, appliedMember));
}

export function useProductRequest(requestId: string, enabled: boolean) {
  return useQuery({ ...productRequestQuery(requestId), enabled });
}
