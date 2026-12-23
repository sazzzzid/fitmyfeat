"use client";

import { useQuery } from "@tanstack/react-query";
import { inventoryMovementsQuery, inventoryQuery } from "@/features/marketplace/inventory/api/inventory.queries";

export function useInventory() {
  return useQuery(inventoryQuery());
}

export function useInventoryMovements(movementProductId: string, enabled: boolean) {
  return useQuery({ ...inventoryMovementsQuery(movementProductId), enabled });
}
