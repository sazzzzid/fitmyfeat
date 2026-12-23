import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const gymSetupKeys = {
  ownerProfile: queryKeyRoots.ownerProfile,
  gym: [...queryKeyRoots.gym, "me"] as const,
  gymConfiguration: [...queryKeyRoots.gym, "configuration"] as const,
};
