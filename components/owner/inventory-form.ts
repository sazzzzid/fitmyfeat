import { isUtcDay } from "@/components/owner/attendance-form";
import { rupeesToPaise } from "@/components/admin/plan-form-schema";
import type { EquipmentAsset, EquipmentCategory, EquipmentStatus } from "@/types/inventory";

export const INVENTORY_INVALID = "Inventory values are not valid";

export const CATEGORY_LABEL: Record<EquipmentCategory, string> = {
  cardio: "Cardio",
  strength: "Strength",
  free_weights: "Free weights",
  machines: "Machines",
  accessories: "Accessories",
  other: "Other",
};

export const STATUS_LABEL: Record<EquipmentStatus, string> = {
  available: "Available",
  in_use: "In use",
  maintenance: "Maintenance",
  retired: "Retired",
};

const CATEGORIES = Object.keys(CATEGORY_LABEL);
const STATUSES = Object.keys(STATUS_LABEL);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SKU = /^[A-Za-z0-9-]{1,40}$/;
const RUPEES = /^\d+(\.\d{1,2})?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function equipmentCreate(input: { name: string; category: string; status: string; location: string; serial: string }) {
  const name = text(input.name, 80);
  if (!name || !isCategory(input.category) || !isStatus(input.status)) return { error: INVENTORY_INVALID };
  const location = optionalText(input.location, 80);
  const serial = optionalText(input.serial, 40);
  if (location === "invalid" || serial === "invalid") return { error: INVENTORY_INVALID };
  return {
    name,
    category: input.category,
    ...(input.status === "available" ? {} : { status: input.status }),
    ...(location ? { location } : {}),
    ...(serial ? { serial } : {}),
  };
}

export function equipmentPatch(current: EquipmentAsset, draft: { name: string; category: string; status: string; location: string; serial: string }) {
  const body: { name?: string; category?: EquipmentCategory; status?: EquipmentStatus; location?: string | null; serial?: string | null } = {};
  if (draft.name !== current.name) {
    const name = text(draft.name, 80);
    if (!name) return { error: INVENTORY_INVALID };
    body.name = name;
  }
  if (draft.category !== current.category) {
    if (!isCategory(draft.category)) return { error: INVENTORY_INVALID };
    body.category = draft.category;
  }
  if (draft.status !== current.status) {
    if (!isStatus(draft.status)) return { error: INVENTORY_INVALID };
    body.status = draft.status;
  }
  const location = clearable(draft.location, current.location, 80);
  const serial = clearable(draft.serial, current.serial, 40);
  if (location === "invalid" || serial === "invalid") return { error: INVENTORY_INVALID };
  if (location !== "same") body.location = location;
  if (serial !== "same") body.serial = serial;
  return Object.keys(body).length > 0 ? body : { error: INVENTORY_INVALID };
}

export function scheduleBody(input: { name: string; everyDays: string; nextDue: string }) {
  const name = text(input.name, 80);
  const everyDays = integer(input.everyDays, 1, 365);
  if (!name || everyDays === null || !isUtcDay(input.nextDue)) return { error: INVENTORY_INVALID };
  return { name, everyDays, nextDue: input.nextDue };
}

export function repairBody(input: { repairedOn: string; note: string; rupees: string }) {
  const note = text(input.note, 300);
  if (!note || !isUtcDay(input.repairedOn)) return { error: INVENTORY_INVALID };
  if (input.rupees.trim().length === 0) return { repairedOn: input.repairedOn, note };
  const costPaise = money(input.rupees);
  return costPaise === null ? { error: INVENTORY_INVALID } : { repairedOn: input.repairedOn, note, costPaise };
}

export function supplierCreate(input: { name: string; phone: string; email: string }) {
  const name = text(input.name, 80);
  const phone = optionalText(input.phone, 40);
  const email = optionalEmail(input.email);
  if (!name || phone === "invalid" || email === "invalid") return { error: INVENTORY_INVALID };
  return { name, ...(phone ? { phone } : {}), ...(email ? { email } : {}) };
}

export function itemCreate(input: { name: string; sku: string; unit: string; onHand: string; reorderAt: string; supplierId: string }) {
  const name = text(input.name, 80);
  if (!name) return { error: INVENTORY_INVALID };
  const sku = input.sku.trim();
  if (sku && !SKU.test(sku)) return { error: INVENTORY_INVALID };
  const unit = input.unit.trim();
  if (unit && unit !== "pcs" && !text(unit, 20)) return { error: INVENTORY_INVALID };
  const onHand = input.onHand.trim().length === 0 ? undefined : integer(input.onHand, 0, 1_000_000);
  const reorderAt = input.reorderAt.trim().length === 0 ? undefined : integer(input.reorderAt, 0, 1_000_000);
  if (onHand === null || reorderAt === null) return { error: INVENTORY_INVALID };
  if (input.supplierId && !UUID.test(input.supplierId)) return { error: INVENTORY_INVALID };
  return {
    name,
    ...(sku ? { sku: sku.toUpperCase() } : {}),
    ...(unit && unit !== "pcs" ? { unit } : {}),
    ...(onHand ? { onHand } : {}),
    ...(reorderAt ? { reorderAt } : {}),
    ...(input.supplierId ? { supplierId: input.supplierId } : {}),
  };
}

export function supplierPatch(
  current: { name: string; phone: string | null; email: string | null },
  draft: { name: string; phone: string; email: string },
) {
  const body: { name?: string; phone?: string | null; email?: string | null } = {};
  if (draft.name !== current.name) {
    const name = text(draft.name, 80);
    if (!name) return { error: INVENTORY_INVALID };
    body.name = name;
  }
  const phone = clearable(draft.phone, current.phone, 40);
  const email = emailChange(draft.email, current.email);
  if (phone === "invalid" || email === "invalid") return { error: INVENTORY_INVALID };
  if (phone !== "same") body.phone = phone;
  if (email !== "same") body.email = email;
  return Object.keys(body).length > 0 ? body : { error: INVENTORY_INVALID };
}

export function itemPatch(
  current: { name: string; sku: string | null; unit: string; onHand: number; reorderAt: number; supplier: { id: string } | null },
  draft: { name: string; sku: string; unit: string; onHand: string; reorderAt: string; supplierId: string },
) {
  const body: { name?: string; sku?: string | null; unit?: string; onHand?: number; reorderAt?: number; supplierId?: string | null } = {};
  if (draft.name !== current.name) {
    const name = text(draft.name, 80);
    if (!name) return { error: INVENTORY_INVALID };
    body.name = name;
  }
  if (draft.sku !== (current.sku ?? "")) {
    if (draft.sku.length === 0) body.sku = null;
    else if (!SKU.test(draft.sku)) return { error: INVENTORY_INVALID };
    else body.sku = draft.sku.toUpperCase();
  }
  if (draft.unit !== current.unit) {
    const unit = text(draft.unit, 20);
    if (!unit) return { error: INVENTORY_INVALID };
    body.unit = unit;
  }
  if (draft.onHand !== String(current.onHand)) {
    const onHand = integer(draft.onHand, 0, 1_000_000);
    if (onHand === null) return { error: INVENTORY_INVALID };
    body.onHand = onHand;
  }
  if (draft.reorderAt !== String(current.reorderAt)) {
    const reorderAt = integer(draft.reorderAt, 0, 1_000_000);
    if (reorderAt === null) return { error: INVENTORY_INVALID };
    body.reorderAt = reorderAt;
  }
  const supplierId = current.supplier?.id ?? "";
  if (draft.supplierId !== supplierId) {
    if (draft.supplierId.length === 0) body.supplierId = null;
    else if (!UUID.test(draft.supplierId)) return { error: INVENTORY_INVALID };
    else body.supplierId = draft.supplierId;
  }
  return Object.keys(body).length > 0 ? body : { error: INVENTORY_INVALID };
}

export function stockChange(input: { delta: string; note: string }) {
  const delta = integer(input.delta, -100_000, 100_000);
  const note = text(input.note, 200);
  if (delta === null || delta === 0 || !note) return { error: INVENTORY_INVALID };
  return { delta, note };
}

export function purchaseBody(input: { supplierId: string; itemId: string; quantity: string; rupees: string; purchasedOn: string; note: string }) {
  const quantity = integer(input.quantity, 1, 100_000);
  const amountPaise = money(input.rupees);
  const note = input.note.trim().length === 0 ? undefined : text(input.note, 200);
  if (!UUID.test(input.supplierId) || !UUID.test(input.itemId) || quantity === null || amountPaise === null || !isUtcDay(input.purchasedOn) || note === null) {
    return { error: INVENTORY_INVALID };
  }
  return { supplierId: input.supplierId, itemId: input.itemId, quantity, amountPaise, purchasedOn: input.purchasedOn, ...(note ? { note } : {}) };
}

function money(value: string): number | null {
  if (!RUPEES.test(value.trim())) return null;
  const paise = rupeesToPaise(value.trim());
  return paise <= 100_000_000 ? paise : null;
}

function clearable(draft: string, current: string | null, max: number): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) return "same";
  if (draft.length === 0) return null;
  const value = text(draft, max);
  return value ?? "invalid";
}

function optionalText(value: string, max: number): string | undefined | "invalid" {
  if (value.trim().length === 0) return undefined;
  return text(value, max) ?? "invalid";
}

function emailChange(draft: string, current: string | null): string | null | "same" | "invalid" {
  if (draft === (current ?? "")) return "same";
  if (draft.length === 0) return null;
  return draft.length <= 80 && EMAIL.test(draft) ? draft : "invalid";
}

function optionalEmail(value: string): string | undefined | "invalid" {
  if (value.trim().length === 0) return undefined;
  return value.length <= 80 && EMAIL.test(value) ? value : "invalid";
}

function text(value: string, max: number): string | null {
  return value.length >= 1 && value.length <= max && /[^\s]/.test(value) ? value : null;
}

function integer(value: string, min: number, max: number): number | null {
  if (!/^-?\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return number >= min && number <= max ? number : null;
}

function isCategory(value: string): value is EquipmentCategory {
  return CATEGORIES.includes(value);
}

function isStatus(value: string): value is EquipmentStatus {
  return STATUSES.includes(value);
}
