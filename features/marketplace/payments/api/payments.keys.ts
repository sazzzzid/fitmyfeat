import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const marketplacePaymentKeys = {
  paymentVerifications: [...queryKeyRoots.gymMarketplace, "payment-verifications"] as const,
  paymentVerification: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "payment-verification", reservationId] as const,
  adminPaymentVerifications: [...queryKeyRoots.marketplace, "payment-verifications"] as const,
  adminPaymentVerification: (reservationId: string) => [...queryKeyRoots.marketplace, "payment-verification", reservationId] as const,
  adminPaymentProof: (proofId: string) => [...queryKeyRoots.marketplace, "payment-proofs", proofId] as const,
};
