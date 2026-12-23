import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const leadKeys = {
  /** Prefix of every lead query. */
  leads: queryKeyRoots.leads,
  leadsList: (stage: string, source: string) => [...queryKeyRoots.leads, "list", stage, source] as const,
  lead: (id: string) => [...queryKeyRoots.leads, "detail", id] as const,
  leadHistory: (id: string) => [...queryKeyRoots.leads, "history", id] as const,
  leadReport: [...queryKeyRoots.leads, "report"] as const,
};
