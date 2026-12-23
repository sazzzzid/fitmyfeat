import { apiClient } from "@/lib/api/client";
import type { CurrentUser } from "@/lib/session/types";

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await apiClient.get<CurrentUser>("/auth/me");
  return response.data;
}
