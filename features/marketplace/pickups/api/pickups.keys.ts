import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const pickupKeys = {
  pickups: (view: string) => [...queryKeyRoots.gymMarketplace, "pickups", view] as const,
  pickupSearch: (reservationNumber: string, member: string) => [...queryKeyRoots.gymMarketplace, "pickups", "search", reservationNumber, member] as const,
  counter: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "counter", reservationId] as const,
  pickupReceipt: (reservationId: string) => [...queryKeyRoots.gymMarketplace, "receipt", reservationId] as const,
};
