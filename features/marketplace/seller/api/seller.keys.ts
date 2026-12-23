import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const sellerKeys = {
  sellerProfile: [...queryKeyRoots.gymMarketplace, "seller-profile"] as const,
  sellerQr: [...queryKeyRoots.gymMarketplace, "seller-profile", "qr"] as const,
};
