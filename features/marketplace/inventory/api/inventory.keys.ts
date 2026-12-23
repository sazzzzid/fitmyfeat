import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const inventoryKeys = {
  inventory: [...queryKeyRoots.gymMarketplace, "inventory"] as const,
  inventoryMovements: (productId = "") => [...queryKeyRoots.gymMarketplace, "inventory", "movements", productId] as const,
};
