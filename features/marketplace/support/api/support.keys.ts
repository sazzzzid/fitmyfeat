import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const supportKeys = {
  productRequests: (status = "", member = "") => [...queryKeyRoots.gymMarketplace, "product-requests", status, member.trim()] as const,
  productRequest: (requestId: string) => [...queryKeyRoots.gymMarketplace, "product-request", requestId] as const,
  requestImage: (requestId: string, imageId: string) => [...queryKeyRoots.gymMarketplace, "product-request", requestId, "image", imageId] as const,
  cancellations: (status = "") => [...queryKeyRoots.gymMarketplace, "cancellations", status] as const,
  marketplaceComplaints: [...queryKeyRoots.gymMarketplace, "complaints"] as const,
  adminComplaints: [...queryKeyRoots.marketplace, "complaints"] as const,
  reconciliations: [...queryKeyRoots.gymMarketplace, "reconciliations"] as const,

};
