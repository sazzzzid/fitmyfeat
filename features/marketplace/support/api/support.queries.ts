import { queryOptions } from "@tanstack/react-query";
import { getAdminComplaints, getCancellations, getComplaints, getProductRequest, getProductRequestImage, getProductRequests } from "@/features/marketplace/support/api/support.fetchers";
import { supportKeys } from "@/features/marketplace/support/api/support.keys";

export function adminComplaintsQuery() {
  return queryOptions({
    queryKey: supportKeys.adminComplaints,
    queryFn: getAdminComplaints,
  });
}

export function cancellationsQuery(status: string) {
  return queryOptions({
    queryKey: supportKeys.cancellations(status),
    queryFn: () => getCancellations(status),
  });
}

export function complaintsQuery() {
  return queryOptions({
    queryKey: supportKeys.marketplaceComplaints,
    queryFn: getComplaints,
  });
}

export function productRequestsQuery(status: string, appliedMember: string) {
  return queryOptions({
    queryKey: supportKeys.productRequests(status, appliedMember),
    queryFn: () => getProductRequests(status, appliedMember),
  });
}

export function productRequestQuery(requestId: string) {
  return queryOptions({
    queryKey: supportKeys.productRequest(requestId),
    queryFn: () => getProductRequest(requestId),
  });
}

/** Read through PrivateBlobImage, which adds its own retry rule. */
export function requestImageQuery(requestId: string, imageId: string) {
  return queryOptions({
    queryKey: supportKeys.requestImage(requestId, imageId),
    queryFn: () => getProductRequestImage(requestId, imageId),
  });
}
