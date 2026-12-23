import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const addonKeys = {
  marketplaceAddon: [...queryKeyRoots.marketplace, "addon"] as const,
  marketplaceGymAddon: (gymId: string) => [...queryKeyRoots.marketplace, "gyms", gymId, "addon"] as const,
  marketplaceGymAddonHistory: (gymId: string) => [...queryKeyRoots.marketplace, "gyms", gymId, "addon", "history"] as const,
  gymMarketplaceAddon: [...queryKeyRoots.gymMarketplace, "addon"] as const,
};
