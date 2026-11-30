export type EquipmentCategory = "cardio" | "strength" | "free_weights" | "machines" | "accessories" | "other";
export type EquipmentStatus = "available" | "in_use" | "maintenance" | "retired";

export interface EquipmentAsset {
  id: string;
  name: string;
  category: EquipmentCategory;
  status: EquipmentStatus;
  location: string | null;
  serial: string | null;
}

export interface MaintenanceSchedule {
  id: string;
  name: string;
  everyDays: number;
  nextDue: string;
}

export interface EquipmentRepair {
  id: string;
  repairedOn: string;
  note: string;
  costPaise: number | null;
}

export interface EquipmentDetail extends EquipmentAsset {
  schedules: MaintenanceSchedule[];
  repairs: EquipmentRepair[];
}

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string | null;
  unit: string;
  onHand: number;
  reorderAt: number;
  lowStock: boolean;
  supplier: { id: string; name: string } | null;
}

export interface StockMovement {
  id: string;
  kind: "adjustment" | "purchase";
  delta: number;
  note: string;
  createdAt: string;
}

export interface InventoryItemDetail extends InventoryItem {
  movements: StockMovement[];
}

export interface Purchase {
  id: string;
  supplierName: string;
  itemName: string;
  quantity: number;
  amountPaise: number;
  purchasedOn: string;
  note: string | null;
}
