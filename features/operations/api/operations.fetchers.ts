import { apiClient } from "@/lib/api/client";
import type { OperationsDashboard } from "@/features/operations/types/operations";

export async function getDashboardOperations(): Promise<OperationsDashboard> {
  const response = await apiClient.get<OperationsDashboard>("/dashboard/operations");
  return response.data;
}
