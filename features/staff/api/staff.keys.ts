import { queryKeyRoots } from "@/lib/api/query-key-roots";

export const staffKeys = {
  roleTemplates: queryKeyRoots.roleTemplates,
  staff: queryKeyRoots.staff,
  staffTrainers: [...queryKeyRoots.staff, "trainers"] as const,
  staffReception: [...queryKeyRoots.staff, "reception"] as const,
  staffManagers: [...queryKeyRoots.staff, "managers"] as const,
  staffProfile: (id: string) => [...queryKeyRoots.staff, "profile", id] as const,
};
