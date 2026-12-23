import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const marketplaceSharedKeys = {
  /** Prefix of the signed-in gym's marketplace status, categories, products, and reservations. */
  gymMarketplace: queryKeyRoots.gymMarketplace,
};
