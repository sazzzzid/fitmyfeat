"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { PERMISSIONS } from "@/constants/permissions";
import { usePermissions } from "@/hooks/use-permissions";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getGymConfiguration } from "@/lib/api/gym-configuration";
import { adjustInventory, getInventory, getInventoryMovements, saveBranchStock } from "@/lib/api/marketplace-inventory";
import { queryKeys } from "@/lib/api/query-keys";
import {
  OWNER_STOCK_ACTIONS,
  adjustmentBody,
  branchStockBody,
  inventoryIdempotencyKey,
  inventoryRowIsOut,
  movementIsSystem,
  movementLabel,
  movementShowsStock,
  replacesGymWideStock,
} from "@/lib/marketplace/inventory";
import { formatMarketplaceTime, marketplaceWords } from "@/lib/marketplace/rules";
import type { InventoryProduct, OwnerStockAction } from "@/types/marketplace-inventory";

type StockDialog = { kind: "adjust" | "branch" | "movements"; product: InventoryProduct };

export function InventoryView() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const inventory = useQuery({ queryKey: queryKeys.inventory, queryFn: getInventory });
  const [dialog, setDialog] = useState<StockDialog | null>(null);
  const movementProductId = dialog?.kind === "movements" ? dialog.product.id : "";
  const movements = useQuery({
    queryKey: queryKeys.inventoryMovements(movementProductId),
    queryFn: () => getInventoryMovements(movementProductId),
    enabled: movementProductId.length > 0,
  });
  const configuration = useQuery({
    queryKey: queryKeys.gymConfiguration,
    queryFn: getGymConfiguration,
    enabled: can(PERMISSIONS.MANAGE_GYM_SETUP),
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 403),
  });

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.inventory });
  }

  if (inventory.isPending) {
    return <LoadingBlock />;
  }
  if (inventory.isError && isStatus(inventory.error, 404)) {
    return <EmptyBlock title="Gym was not found" />;
  }
  if (inventory.isError) {
    return <ErrorBlock message={getErrorMessage(inventory.error)} onRetry={() => void inventory.refetch()} />;
  }
  if (!inventory.data) {
    return null;
  }
  const products = inventory.data.products;
  const showBranches = can(PERMISSIONS.MANAGE_GYM_SETUP) && !configuration.isError && configuration.data !== undefined;
  const selected = dialog === null ? null : products.find((product) => product.id === dialog.product.id) ?? dialog.product;

  async function saved() {
    await refresh();
    setDialog(null);
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Count label="Total products" value={inventory.data.totalProducts} />
        <Count label="Available" value={inventory.data.availableProducts} />
        <Count label="Out of stock" value={inventory.data.outOfStockProducts} />
      </div>
      {products.length === 0 ? <EmptyBlock title="No products yet." /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Availability</TableHead>
              <TableHead>Stock on hand</TableHead>
              <TableHead>Reserved</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => {
              const out = inventoryRowIsOut(product);
              return (
                <TableRow key={product.id}>
                  <TableCell>{product.name}</TableCell>
                  <TableCell>{product.sku ?? ""}</TableCell>
                  <TableCell>{marketplaceWords(product.status)}</TableCell>
                  <TableCell>{product.availability ? "On" : "Off"}</TableCell>
                  <TableCell>{product.stockOnHand}</TableCell>
                  <TableCell>{product.reservedQuantity}</TableCell>
                  <TableCell>
                    <StatusText label={String(product.available)} tone={out ? "warning" : "success"} />
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={() => setDialog({ kind: "adjust", product })}>Adjust</Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" />}>
                          Actions
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {showBranches ? (
                            <DropdownMenuItem onClick={() => setDialog({ kind: "branch", product })}>Branch stock</DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem onClick={() => setDialog({ kind: "movements", product })}>Movements</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {dialog?.kind === "adjust" && selected ? (
        <Dialog open onOpenChange={(open) => { if (!open) setDialog(null); }}>
          <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Adjust stock</DialogTitle>
            </DialogHeader>
            <AdjustmentForm product={selected} onChanged={saved} />
          </DialogContent>
        </Dialog>
      ) : null}
      {dialog?.kind === "branch" && selected && configuration.data ? (
        <Dialog open onOpenChange={(open) => { if (!open) setDialog(null); }}>
          <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Branch stock</DialogTitle>
            </DialogHeader>
            <BranchStockForm product={selected} branches={configuration.data.branches} onChanged={saved} />
          </DialogContent>
        </Dialog>
      ) : null}
      {dialog?.kind === "movements" && selected ? (
        <Dialog open onOpenChange={(open) => { if (!open) setDialog(null); }}>
          <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>{selected.name} movements</DialogTitle>
            </DialogHeader>
            {movements.isPending ? <LoadingBlock /> : null}
            {movements.isError ? <ErrorBlock message={getErrorMessage(movements.error)} onRetry={() => void movements.refetch()} /> : null}
            {movements.data && movements.data.movements.length === 0 ? <EmptyBlock title="No stock movements." /> : null}
            {movements.data && movements.data.movements.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Stock on hand</TableHead>
                    <TableHead>Reserved</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.data.movements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell>{formatMarketplaceTime(movement.createdAt)}</TableCell>
                      <TableCell className="whitespace-normal">
                        {movementLabel(movement.action)}
                        {movementIsSystem(movement.action) ? <span className="mt-1 block text-xs text-muted-foreground">Read-only</span> : null}
                      </TableCell>
                      <TableCell>
                        {movementShowsStock(movement.action) ? `${movement.quantityBefore} to ${movement.quantityAfter}` : "Not a stock change"}
                      </TableCell>
                      <TableCell>{movement.reservedBefore} to {movement.reservedAfter}</TableCell>
                      <TableCell className="whitespace-normal">{movement.reason}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : null}
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </div>
  );
}

function AdjustmentForm({
  product,
  onChanged,
}: {
  product: InventoryProduct;
  onChanged: () => Promise<void>;
}) {
  const [action, setAction] = useState<OwnerStockAction>("purchase");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [attempt, setAttempt] = useState<{ key: string; signature: string } | null>(null);
  const productId = product.id;
  const signed = action === "correction" || action === "adjustment";

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const signature = JSON.stringify({ productId, action, amount, reason });
        const key = attempt?.signature === signature ? attempt.key : inventoryIdempotencyKey();
        const body = adjustmentBody({ action, productId, amount, reason, idempotencyKey: key });
        if ("error" in body) {
          setMessage(body.error);
          return;
        }
        setAttempt({ key, signature });
        setPending(true);
        setMessage(null);
        void adjustInventory(body)
          .then(async () => {
            setAttempt(null);
            setAmount("");
            setReason("");
            toast.add({ title: "Stock updated", type: "success" });
            await onChanged();
          })
          .catch((error: unknown) => {
            if (!isStatus(error, 0)) {
              setAttempt(null);
            }
            setMessage(getErrorMessage(error));
          })
          .finally(() => setPending(false));
      }}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <ChoiceSelect
        id="adjust-action"
        label="Action"
        value={action}
        items={OWNER_STOCK_ACTIONS.map((item) => ({ value: item, label: movementLabel(item) }))}
        onChange={(value) => setAction(value === "damaged" || value === "expired" || value === "correction" || value === "adjustment" ? value : "purchase")}
      />
      <div className="space-y-2">
        <Label htmlFor="adjust-amount">{signed ? "Quantity change" : "Quantity"}</Label>
        <input id="adjust-amount" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" />
        <p className="text-sm text-muted-foreground">Reserved now: {product.reservedQuantity}. Stock on hand cannot fall below that.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="adjust-reason">Reason</Label>
        <Textarea id="adjust-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
      </div>
      <Button type="submit" disabled={pending} className="w-fit">{pending ? "Saving" : "Record adjustment"}</Button>
    </form>
  );
}

function BranchStockForm({
  product,
  branches,
  onChanged,
}: {
  product: InventoryProduct;
  branches: { id: string; name: string }[];
  onChanged: () => Promise<void>;
}) {
  const productId = product.id;
  const [branchId, setBranchId] = useState("");
  const [stockOnHand, setStockOnHand] = useState("");
  const [availability, setAvailability] = useState(true);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [attempt, setAttempt] = useState<{ key: string; signature: string } | null>(null);

  if (branches.length === 0) {
    return <p className="text-sm text-muted-foreground">This gym has no branches.</p>;
  }

  function submit(force: boolean) {
    if (!force && product && replacesGymWideStock(product)) {
      setConfirming(true);
      return;
    }
    const signature = JSON.stringify({ productId, branchId, stockOnHand, availability, reason });
    const key = attempt?.signature === signature ? attempt.key : inventoryIdempotencyKey();
    const body = branchStockBody({ stockOnHand, availability, reason, idempotencyKey: key });
    if ("error" in body || branchId.length === 0) {
      setMessage("error" in body ? body.error : "Choose a branch.");
      return;
    }
    setAttempt({ key, signature });
    setPending(true);
    setMessage(null);
    setConfirming(false);
    void saveBranchStock(productId, branchId, body)
      .then(async () => {
        setAttempt(null);
        toast.add({ title: "Branch stock saved", type: "success" });
        await onChanged();
      })
      .catch((error: unknown) => {
        if (!isStatus(error, 0)) {
          setAttempt(null);
        }
        setMessage(getErrorMessage(error));
      })
      .finally(() => setPending(false));
  }

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
    >
      <p className="text-sm text-muted-foreground">Reservations hold a unit of the product, not of a branch. The product reserved count is the live hold.</p>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <ChoiceSelect id="branch-branch" label="Branch" value={branchId} items={branches.map((item) => ({ value: item.id, label: item.name }))} placeholder="Choose a branch" onChange={setBranchId} />
      <div className="space-y-2">
        <Label htmlFor="branch-stock">Stock on hand</Label>
        <input id="branch-stock" inputMode="numeric" value={stockOnHand} onChange={(event) => setStockOnHand(event.target.value)} className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm" />
        <p className="text-sm text-muted-foreground">Product reserved: {product.reservedQuantity}.</p>
      </div>
      <Label className="font-normal">
        <Checkbox checked={availability} onCheckedChange={(checked) => setAvailability(checked === true)} />
        Branch available
      </Label>
      <div className="space-y-2">
        <Label htmlFor="branch-reason">Reason</Label>
        <Textarea id="branch-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
      </div>
      <Button type="submit" disabled={pending} className="w-fit">{pending ? "Saving" : "Save branch stock"}</Button>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace gym-wide stock</DialogTitle>
            <DialogDescription>
              This product has gym-wide stock and no branch rows. Saving this branch replaces the product total with this branch count. Do not also post a gym-wide adjustment for the same units.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button type="button" onClick={() => submit(true)}>Save branch stock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
