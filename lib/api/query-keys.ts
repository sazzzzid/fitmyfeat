import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const queryKeys = {
  currentUser: queryKeyRoots.currentUser,
  /** Prefix of admin marketplace settings, gyms, history, and categories. */
  marketplace: queryKeyRoots.marketplace,
  marketplaceSettings: [...queryKeyRoots.marketplace, "settings"] as const,
  marketplaceGyms: [...queryKeyRoots.marketplace, "gyms"] as const,
  marketplaceHistory: (gymId = "") => [...queryKeyRoots.marketplace, "history", gymId] as const,
  marketplaceAddon: [...queryKeyRoots.marketplace, "addon"] as const,
  marketplaceGymAddon: (gymId: string) => [...queryKeyRoots.marketplace, "gyms", gymId, "addon"] as const,
  marketplaceGymAddonHistory: (gymId: string) => [...queryKeyRoots.marketplace, "gyms", gymId, "addon", "history"] as const,
  gymMarketplaceAddon: [...queryKeyRoots.gymMarketplace, "addon"] as const,
  reservationUpiQr: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "reservations", reservationId, "upi-qr"] as const,
  paymentProof: (proofId: string) => [...queryKeyRoots.gymMarketplace, "payment-proofs", proofId] as const,
  productRequests: (status = "", member = "") => [...queryKeyRoots.gymMarketplace, "product-requests", status, member.trim()] as const,
  productRequest: (requestId: string) => [...queryKeyRoots.gymMarketplace, "product-request", requestId] as const,
  requestImage: (requestId: string, imageId: string) => [...queryKeyRoots.gymMarketplace, "product-request", requestId, "image", imageId] as const,
  cancellations: (status = "") => [...queryKeyRoots.gymMarketplace, "cancellations", status] as const,
  marketplaceComplaints: [...queryKeyRoots.gymMarketplace, "complaints"] as const,
  adminComplaints: [...queryKeyRoots.marketplace, "complaints"] as const,
  pickups: (view: string) => [...queryKeyRoots.gymMarketplace, "pickups", view] as const,
  pickupSearch: (reservationNumber: string, member: string) => [...queryKeyRoots.gymMarketplace, "pickups", "search", reservationNumber, member] as const,
  counter: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "counter", reservationId] as const,
  pickupReceipt: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "receipt", reservationId] as const,
  reconciliations: [...queryKeyRoots.gymMarketplace, "reconciliations"] as const,
};
