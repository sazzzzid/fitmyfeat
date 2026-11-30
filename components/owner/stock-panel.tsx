"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { itemCreate, itemPatch, purchaseBody, stockChange, supplierCreate, supplierPatch } from "@/components/owner/inventory-form";
import { DashboardCard } from "@/components/owner/dashboard-card";
import { QueryResult } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import {
  adjustStock,
  createInventoryItem,
  createPurchase,
  createSupplier,
  getInventory,
  getInventoryAlerts,
  getInventoryItem,
  getPurchases,
  getSuppliers,
  updateInventoryItem,
  updateSupplier,
} from "@/lib/api/inventory";
import { queryKeys } from "@/lib/api/query-keys";
import { formatCount, formatDateTime, formatDay, formatPaise } from "@/lib/format";
import type { InventoryItemDetail, Supplier } from "@/types/inventory";

export function StockPanel() {
  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Suppliers />
        <Alerts />
      </div>
      <Items />
      <Purchases />
    </div>
  );
}

function Suppliers() {
  const client = useQueryClient();
  const suppliers = useQuery({ queryKey: queryKeys.suppliers, queryFn: getSuppliers, retry: false });
  const [draft, setDraft] = useState({ name: "", phone: "", email: "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Suppliers">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = supplierCreate(draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void createSupplier(body).then(() => {
          setDraft({ name: "", phone: "", email: "" });
          void client.invalidateQueries({ queryKey: queryKeys.suppliers });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Text label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Text label="Phone" value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} />
          <Text label="Email" value={draft.email} onChange={(email) => setDraft({ ...draft, email })} />
        </div>
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Add supplier</Button>
      </form>
      <QueryResult isLoading={suppliers.isLoading} isError={suppliers.isError} error={suppliers.error} onRetry={() => void suppliers.refetch()}>
        <ul>{suppliers.data?.suppliers.map((supplier) => <SupplierRow key={supplier.id} supplier={supplier} />)}</ul>
      </QueryResult>
    </DashboardCard>
  );
}

function SupplierRow({ supplier }: { supplier: Supplier }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState({ name: supplier.name, phone: supplier.phone ?? "", email: supplier.email ?? "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <li className="space-y-3 border-t border-border py-3 text-sm first:border-t-0 first:pt-0">
      <div className="grid gap-3 sm:grid-cols-3">
        <Text label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
        <Text label="Phone" value={draft.phone} onChange={(phone) => setDraft({ ...draft, phone })} />
        <Text label="Email" value={draft.email} onChange={(email) => setDraft({ ...draft, email })} />
      </div>
      {error ? <Alert message={error} /> : null}
      <Button type="button" variant="outline" size="sm" onClick={() => {
        const body = supplierPatch(supplier, draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void updateSupplier(supplier.id, body).then(() => void client.invalidateQueries({ queryKey: queryKeys.suppliers })).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>Save</Button>
    </li>
  );
}

function Items() {
  const client = useQueryClient();
  const items = useQuery({ queryKey: queryKeys.inventory, queryFn: getInventory, retry: false });
  const suppliers = useQuery({ queryKey: queryKeys.suppliers, queryFn: getSuppliers, retry: false });
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", sku: "", unit: "", onHand: "", reorderAt: "", supplierId: "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Stock">
      <p className="text-sm text-muted-foreground">Stock is separate from equipment. Low stock means the quantity on hand is at or below the reorder point.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = itemCreate(draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void createInventoryItem(body).then(() => {
          setDraft({ name: "", sku: "", unit: "", onHand: "", reorderAt: "", supplierId: "" });
          void client.invalidateQueries({ queryKey: ["inventory"] });
          toast.add({ title: "Item saved", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Text label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Text label="SKU" value={draft.sku} onChange={(sku) => setDraft({ ...draft, sku })} />
          <Text label="Unit" value={draft.unit} onChange={(unit) => setDraft({ ...draft, unit })} />
          <Text label="On hand" value={draft.onHand} onChange={(onHand) => setDraft({ ...draft, onHand })} />
          <Text label="Reorder at" value={draft.reorderAt} onChange={(reorderAt) => setDraft({ ...draft, reorderAt })} />
          <SupplierChoice value={draft.supplierId} suppliers={suppliers.data?.suppliers ?? []} onChange={(supplierId) => setDraft({ ...draft, supplierId })} />
        </div>
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Add item</Button>
      </form>
      <QueryResult isLoading={items.isLoading} isError={items.isError} error={items.error} onRetry={() => void items.refetch()}>
        <ul className="text-sm">
          {items.data?.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <span>
                <span className="font-medium">{item.name}</span>
                <span className="mt-0.5 block text-muted-foreground">
                  {formatCount(item.onHand)} {item.unit}
                  {item.sku ? ` · ${item.sku}` : ""}
                  {item.lowStock ? " · Low stock" : ""}
                </span>
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => setSelected(item.id)}>Open</Button>
            </li>
          ))}
        </ul>
      </QueryResult>
      {selected ? <ItemEditor id={selected} suppliers={suppliers.data?.suppliers ?? []} /> : null}
    </DashboardCard>
  );
}

function ItemEditor({ id, suppliers }: { id: string; suppliers: Supplier[] }) {
  const detail = useQuery({ queryKey: queryKeys.inventoryItem(id), queryFn: () => getInventoryItem(id), retry: false });
  return (
    <QueryResult isLoading={detail.isLoading} isError={detail.isError} error={detail.error} onRetry={() => void detail.refetch()}>
      {detail.data ? <ItemForm item={detail.data} suppliers={suppliers} /> : null}
    </QueryResult>
  );
}

function ItemForm({ item, suppliers }: { item: InventoryItemDetail; suppliers: Supplier[] }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState({ name: item.name, sku: item.sku ?? "", unit: item.unit, onHand: String(item.onHand), reorderAt: String(item.reorderAt), supplierId: item.supplier?.id ?? "" });
  const [stock, setStock] = useState({ delta: "", note: "" });
  const [error, setError] = useState<string | null>(null);
  function refresh() {
    void client.invalidateQueries({ queryKey: ["inventory"] });
  }
  return (
    <div className="space-y-3 border-t border-border pt-4">
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = itemPatch(item, draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void updateInventoryItem(item.id, body).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Text label="Name" value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          <Text label="SKU" value={draft.sku} onChange={(sku) => setDraft({ ...draft, sku })} />
          <Text label="Unit" value={draft.unit} onChange={(unit) => setDraft({ ...draft, unit })} />
          <Text label="On hand" value={draft.onHand} onChange={(onHand) => setDraft({ ...draft, onHand })} />
          <Text label="Reorder at" value={draft.reorderAt} onChange={(reorderAt) => setDraft({ ...draft, reorderAt })} />
          <SupplierChoice value={draft.supplierId} suppliers={suppliers} onChange={(supplierId) => setDraft({ ...draft, supplierId })} />
        </div>
        <Button type="submit">Save item</Button>
      </form>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = stockChange(stock);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void adjustStock(item.id, body).then(refresh).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label="Stock change" value={stock.delta} onChange={(delta) => setStock({ ...stock, delta })} />
          <Text label="Note" value={stock.note} onChange={(note) => setStock({ ...stock, note })} />
        </div>
        <Button type="submit">Update stock</Button>
      </form>
      <ul className="text-sm">
        {item.movements.map((movement) => (
          <li key={movement.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
            <span className="font-medium">{movement.kind} · {movement.delta}</span>
            <span className="mt-0.5 block text-muted-foreground">{movement.note} · {formatDateTime(movement.createdAt)}</span>
          </li>
        ))}
      </ul>
      {error ? <Alert message={error} /> : null}
    </div>
  );
}

function Alerts() {
  const alerts = useQuery({ queryKey: queryKeys.inventoryAlerts, queryFn: getInventoryAlerts, retry: false });
  return (
    <DashboardCard title="Low stock">
      <p className="text-sm text-muted-foreground">These items are at or below their reorder point. Nothing is sent.</p>
      <QueryResult isLoading={alerts.isLoading} isError={alerts.isError} error={alerts.error} onRetry={() => void alerts.refetch()}>
        <ul className="text-sm">
          {alerts.data?.alerts.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <span className="font-medium">{item.name}</span>
              <span className="text-muted-foreground">{formatCount(item.onHand)} / reorder {formatCount(item.reorderAt)}</span>
            </li>
          ))}
          {alerts.data?.alerts.length === 0 ? <li className="text-muted-foreground">No low-stock items.</li> : null}
        </ul>
      </QueryResult>
    </DashboardCard>
  );
}

function Purchases() {
  const client = useQueryClient();
  const purchases = useQuery({ queryKey: queryKeys.purchases, queryFn: getPurchases, retry: false });
  const suppliers = useQuery({ queryKey: queryKeys.suppliers, queryFn: getSuppliers, retry: false });
  const items = useQuery({ queryKey: queryKeys.inventory, queryFn: getInventory, retry: false });
  const [draft, setDraft] = useState({ supplierId: "", itemId: "", quantity: "", rupees: "", purchasedOn: "", note: "" });
  const [error, setError] = useState<string | null>(null);
  return (
    <DashboardCard title="Purchases">
      <p className="text-sm text-muted-foreground">A purchase increases stock and records the movement. It does not create an expense.</p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const body = purchaseBody(draft);
        if ("error" in body) return setError(body.error ?? "Inventory values are not valid");
        setError(null);
        void createPurchase(body).then(() => {
          void client.invalidateQueries({ queryKey: queryKeys.purchases });
          void client.invalidateQueries({ queryKey: ["inventory"] });
          toast.add({ title: "Purchase recorded", type: "success" });
        }).catch((caught: unknown) => setError(getErrorMessage(caught)));
      }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <SupplierChoice value={draft.supplierId} suppliers={suppliers.data?.suppliers ?? []} onChange={(supplierId) => setDraft({ ...draft, supplierId })} />
          <div className="space-y-2">
            <Label htmlFor="purchase-item">Item</Label>
            <InsetSelect id="purchase-item" value={draft.itemId} onChange={(itemId) => setDraft({ ...draft, itemId })}>
              <option value="">Choose</option>
              {items.data?.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </InsetSelect>
          </div>
          <Text label="Quantity" value={draft.quantity} onChange={(quantity) => setDraft({ ...draft, quantity })} />
          <Text label="Amount in rupees" value={draft.rupees} onChange={(rupees) => setDraft({ ...draft, rupees })} />
          <Text label="Purchased on" value={draft.purchasedOn} onChange={(purchasedOn) => setDraft({ ...draft, purchasedOn })} />
          <Text label="Note" value={draft.note} onChange={(note) => setDraft({ ...draft, note })} />
        </div>
        {error ? <Alert message={error} /> : null}
        <Button type="submit">Record purchase</Button>
      </form>
      <QueryResult isLoading={purchases.isLoading} isError={purchases.isError} error={purchases.error} onRetry={() => void purchases.refetch()}>
        <ul className="text-sm">
          {purchases.data?.purchases.map((purchase) => (
            <li key={purchase.id} className="border-t border-border py-3 first:border-t-0 first:pt-0">
              <span className="font-medium">{purchase.itemName}</span>
              <span className="mt-0.5 block text-muted-foreground">
                {purchase.supplierName} · {formatCount(purchase.quantity)} · {formatPaise(purchase.amountPaise)} · {formatDay(purchase.purchasedOn)}
              </span>
            </li>
          ))}
        </ul>
      </QueryResult>
    </DashboardCard>
  );
}

function SupplierChoice({ value, suppliers, onChange }: { value: string; suppliers: Supplier[]; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>Supplier</Label>
      <InsetSelect value={value} onChange={onChange}>
        <option value="">None</option>
        {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
      </InsetSelect>
    </div>
  );
}

function InsetSelect({
  id,
  value,
  onChange,
  children,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        className="h-8 w-full appearance-none rounded-lg border border-input bg-transparent py-0 pr-10 pl-2.5 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}

function Text({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function Alert({ message }: { message: string }) {
  return <p className="text-sm text-destructive" role="alert">{message}</p>;
}
