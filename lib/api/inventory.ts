import { apiClient } from "@/lib/api/client";
import type {
  EquipmentAsset,
  EquipmentCategory,
  EquipmentDetail,
  EquipmentRepair,
  InventoryItem,
  InventoryItemDetail,
  MaintenanceSchedule,
  Purchase,
  Supplier,
} from "@/types/inventory";

export async function getEquipment(category?: EquipmentCategory): Promise<{ equipment: EquipmentAsset[] }> {
  const response = await apiClient.get<{ equipment: EquipmentAsset[] }>("/equipment", { params: category ? { category } : undefined });
  return response.data;
}

export async function createEquipment(body: {
  name: string;
  category: EquipmentCategory;
  status?: EquipmentAsset["status"];
  location?: string;
  serial?: string;
}): Promise<EquipmentAsset> {
  const response = await apiClient.post<EquipmentAsset>("/equipment", body);
  return response.data;
}

export async function getEquipmentDetail(id: string): Promise<EquipmentDetail> {
  const response = await apiClient.get<EquipmentDetail>(`/equipment/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateEquipment(id: string, body: {
  name?: string;
  category?: EquipmentCategory;
  status?: EquipmentAsset["status"];
  location?: string | null;
  serial?: string | null;
}): Promise<EquipmentAsset> {
  const response = await apiClient.patch<EquipmentAsset>(`/equipment/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function addSchedule(id: string, body: { name: string; everyDays: number; nextDue: string }): Promise<MaintenanceSchedule> {
  const response = await apiClient.post<MaintenanceSchedule>(`/equipment/${encodeURIComponent(id)}/schedules`, body);
  return response.data;
}

export async function completeSchedule(id: string, note?: string): Promise<EquipmentRepair> {
  const response = await apiClient.post<EquipmentRepair>(`/maintenance-schedules/${encodeURIComponent(id)}/complete`, note ? { note } : {});
  return response.data;
}

export async function addRepair(id: string, body: { repairedOn: string; note: string; costPaise?: number }): Promise<EquipmentRepair> {
  const response = await apiClient.post<EquipmentRepair>(`/equipment/${encodeURIComponent(id)}/repairs`, body);
  return response.data;
}

export async function getSuppliers(): Promise<{ suppliers: Supplier[] }> {
  const response = await apiClient.get<{ suppliers: Supplier[] }>("/suppliers");
  return response.data;
}

export async function createSupplier(body: { name: string; phone?: string; email?: string }): Promise<Supplier> {
  const response = await apiClient.post<Supplier>("/suppliers", body);
  return response.data;
}

export async function updateSupplier(id: string, body: { name?: string; phone?: string | null; email?: string | null }): Promise<Supplier> {
  const response = await apiClient.patch<Supplier>(`/suppliers/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function getInventory(): Promise<{ items: InventoryItem[] }> {
  const response = await apiClient.get<{ items: InventoryItem[] }>("/inventory");
  return response.data;
}

export async function createInventoryItem(body: {
  name: string;
  sku?: string;
  unit?: string;
  onHand?: number;
  reorderAt?: number;
  supplierId?: string;
}): Promise<InventoryItem> {
  const response = await apiClient.post<InventoryItem>("/inventory", body);
  return response.data;
}

export async function getInventoryItem(id: string): Promise<InventoryItemDetail> {
  const response = await apiClient.get<InventoryItemDetail>(`/inventory/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateInventoryItem(id: string, body: {
  name?: string;
  sku?: string | null;
  unit?: string;
  onHand?: number;
  reorderAt?: number;
  supplierId?: string | null;
}): Promise<InventoryItemDetail> {
  const response = await apiClient.patch<InventoryItemDetail>(`/inventory/${encodeURIComponent(id)}`, body);
  return response.data;
}

export async function adjustStock(id: string, body: { delta: number; note: string }): Promise<InventoryItemDetail> {
  const response = await apiClient.post<InventoryItemDetail>(`/inventory/${encodeURIComponent(id)}/stock`, body);
  return response.data;
}

export async function getInventoryAlerts(): Promise<{ alerts: InventoryItem[] }> {
  const response = await apiClient.get<{ alerts: InventoryItem[] }>("/inventory/alerts");
  return response.data;
}

export async function getPurchases(): Promise<{ purchases: Purchase[] }> {
  const response = await apiClient.get<{ purchases: Purchase[] }>("/purchases");
  return response.data;
}

export async function createPurchase(body: {
  supplierId: string;
  itemId: string;
  quantity: number;
  amountPaise: number;
  purchasedOn: string;
  note?: string;
}): Promise<Purchase> {
  const response = await apiClient.post<Purchase>("/purchases", body);
  return response.data;
}
