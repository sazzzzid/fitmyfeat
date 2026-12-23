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
};
