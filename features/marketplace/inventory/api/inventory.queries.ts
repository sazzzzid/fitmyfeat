import { queryOptions } from "@tanstack/react-query";
import { getInventory, getInventoryMovements } from "@/features/marketplace/inventory/api/inventory.fetchers";
import { inventoryKeys } from "@/features/marketplace/inventory/api/inventory.keys";

export function inventoryQuery() {
  return queryOptions({
    queryKey: inventoryKeys.inventory,
    queryFn: getInventory,
  });
}

export function inventoryMovementsQuery(movementProductId: string) {
  return queryOptions({
    queryKey: inventoryKeys.inventoryMovements(movementProductId),
    queryFn: () => getInventoryMovements(movementProductId),
  });
}
