// Public surface of the marketplace/inventory feature. Other features, legacy folders and app/ import only from here.
export { useInventory } from "@/features/marketplace/inventory/api/inventory.hooks";
export { inventoryKeys } from "@/features/marketplace/inventory/api/inventory.keys";
export { InventoryView } from "@/features/marketplace/inventory/components/inventory-view";
export { BELOW_RESERVED_MESSAGE, NEGATIVE_STOCK_MESSAGE, branchFreeUnits, branchReservationProblem, branchStockTotal, productStockError, stockedPerBranch } from "@/features/marketplace/inventory/lib/inventory";
export type { InventoryProduct } from "@/features/marketplace/inventory/types/marketplace-inventory";
