import { apiClient } from "@/lib/api/client";
import type {
  BranchStockBody,
  InventoryAdjustmentBody,
  InventoryMovement,
  InventoryMovementList,
  InventorySummary,
} from "@/features/marketplace/inventory/types/marketplace-inventory";

export async function getInventory(): Promise<InventorySummary> {
  const response = await apiClient.get<InventorySummary>("/gym-marketplace/inventory");
  return response.data;
}

export async function getInventoryMovements(productId = ""): Promise<InventoryMovementList> {
  const response = await apiClient.get<InventoryMovementList>("/gym-marketplace/inventory/movements", {
    params: productId.length > 0 ? { productId } : {},
  });
  return response.data;
}

export async function adjustInventory(body: InventoryAdjustmentBody): Promise<InventoryMovement> {
  const response = await apiClient.post<InventoryMovement>("/gym-marketplace/inventory/adjustments", body);
  return response.data;
}

export async function saveBranchStock(productId: string, branchId: string, body: BranchStockBody): Promise<InventoryMovement> {
  const response = await apiClient.put<InventoryMovement>(`/gym-marketplace/products/${productId}/branches/${branchId}/stock`, body);
  return response.data;
}
