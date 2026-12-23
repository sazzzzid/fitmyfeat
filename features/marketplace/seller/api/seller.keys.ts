import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const sellerKeys = {
  sellerProfile: [...queryKeyRoots.gymMarketplace, "seller-profile"] as const,
  sellerQr: [...queryKeyRoots.gymMarketplace, "seller-profile", "qr"] as const,
  reservationUpiQr: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "reservations", reservationId, "upi-qr"] as const,
  paymentProof: (proofId: string) => [...queryKeyRoots.gymMarketplace, "payment-proofs", proofId] as const,
};
