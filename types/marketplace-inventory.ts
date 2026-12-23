import type { MarketplaceProductStatus } from "@/features/marketplace/shared";

export type InventoryMovementAction =
  | "purchase"
  | "damaged"
  | "expired"
  | "correction"
  | "adjustment"
  | "hold"
  | "confirmation"
  | "cancellation"
  | "pickup";

export type OwnerStockAction = "purchase" | "damaged" | "expired" | "correction" | "adjustment";

export interface InventoryBranchStock {
  branchId: string;
  stockOnHand: number;
  availability: boolean;
  reservedQuantity: number;
}

export interface InventoryProduct {
  id: string;
  name: string;
  sku: string | null;
  status: MarketplaceProductStatus;
  availability: boolean;
  stockOnHand: number;
  reservedQuantity: number;
  available: number;
  branches: InventoryBranchStock[];
}

export interface InventorySummary {
  totalProducts: number;
  availableProducts: number;
  outOfStockProducts: number;
  products: InventoryProduct[];
}

export interface InventoryMovement {
  id: string;
  productId: string;
  branchId: string | null;
  reservationId: string | null;
  action: InventoryMovementAction | string;
  quantityBefore: number;
  quantityAfter: number;
  reservedBefore: number;
  reservedAfter: number;
  reason: string;
  actorUserId: string;
  createdAt: string;
}

export interface InventoryMovementList {
  movements: InventoryMovement[];
}

export interface InventoryAdjustmentBody {
  action: OwnerStockAction;
  productId: string;
  quantity?: number;
  quantityDelta?: number;
  reason: string;
  idempotencyKey: string;
  branchId?: string;
}

export interface BranchStockBody {
  stockOnHand: number;
  availability?: boolean;
  reason: string;
  idempotencyKey: string;
}
