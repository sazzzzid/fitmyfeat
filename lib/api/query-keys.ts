import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const queryKeys = {
  currentUser: queryKeyRoots.currentUser,
  /** Prefix of admin marketplace settings, gyms, history, and categories. */
  marketplace: queryKeyRoots.marketplace,
  marketplaceSettings: [...queryKeyRoots.marketplace, "settings"] as const,
  marketplaceGyms: [...queryKeyRoots.marketplace, "gyms"] as const,
  marketplaceHistory: (gymId = "") => [...queryKeyRoots.marketplace, "history", gymId] as const,
};
