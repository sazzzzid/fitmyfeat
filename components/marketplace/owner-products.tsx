"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { paiseToRupees } from "@/components/admin/plan-form-schema";
import { CatalogEditor, type CatalogStock } from "@/components/marketplace/catalog-editor";
import { catalogPatch, catalogWrite, changedReviewField, emptyCatalogForm, type CatalogFormValues } from "@/components/marketplace/catalog-form";
import { RestrictionList } from "@/components/marketplace/restrictions";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { StatusText, type StatusTone } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { API_MESSAGES } from "@/constants/api-messages";
import { optimizeImage } from "@/lib/images/optimize";
import { formatDateTime, formatPaise } from "@/lib/format";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getGymMarketplace, getGymMarketplaceCategories, getGymMarketplaceProducts } from "@/lib/api/marketplace";
import {
  archiveCatalogProduct,
  pauseCatalogProduct,
  publishCatalogProduct,
  removeCatalogImage,
  resumeCatalogProduct,
  updateCatalogProduct,
  uploadCatalogImage,
  createCatalogProduct,
  type ProductImageUpload,
} from "@/lib/api/marketplace-catalog";
import { getInventory } from "@/lib/api/marketplace-inventory";
import { getSellerProfile } from "@/lib/api/marketplace-seller";
import { queryKeys } from "@/lib/api/query-keys";
import { ARCHIVE_MESSAGE, REVIEW_AGAIN_MESSAGE, catalogActions, catalogStatusNote, needsReviewAgain, outOfStockWithNoUnits, ownerCatalogRow } from "@/lib/marketplace/catalog";
import { branchStockTotal, stockedPerBranch } from "@/lib/marketplace/inventory";
import { marketplaceBranchStockPath } from "@/constants/routes";
import { expiryLocalInput, expiryWarning, foodListingIssue, foodListingMessage } from "@/lib/marketplace/compliance";
import { marketplaceImageError, readMarketplaceImage } from "@/lib/marketplace/seller";
import { marketplaceWords } from "@/lib/marketplace/rules";
import type { MarketplaceCategory, MarketplaceProduct } from "@/types/marketplace";
import type { InventoryProduct } from "@/types/marketplace-inventory";

export function OwnerMarketplaceProducts() {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: queryKeys.gymMarketplace, queryFn: getGymMarketplace });
  const products = useQuery({ queryKey: queryKeys.gymMarketplaceProducts, queryFn: getGymMarketplaceProducts });
  const inventory = useQuery({ queryKey: queryKeys.inventory, queryFn: getInventory });
  const allowed = status.data?.productManagementAllowed === true;
  const categories = useQuery({
    queryKey: queryKeys.gymMarketplaceCategories,
    queryFn: getGymMarketplaceCategories,
    enabled: status.isSuccess,
  });
  const seller = useQuery({
    queryKey: queryKeys.sellerProfile,
    queryFn: getSellerProfile,
    enabled: status.isSuccess,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404) && !isStatus(error, 409),
  });
  const sellerLicense = seller.data?.fssaiLicense ?? null;

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymMarketplace });
  }

  if (status.isPending || products.isPending || (status.isSuccess && categories.isPending)) {
    return <LoadingBlock />;
  }
  if (status.isError && isStatus(status.error, 404)) {
    return <EmptyBlock title={API_MESSAGES.gymNotFound} />;
  }
  if (status.isError) {
    return <ErrorBlock message={getErrorMessage(status.error)} onRetry={() => void status.refetch()} />;
  }
  if (products.isError) {
    return <ErrorBlock message={getErrorMessage(products.error)} onRetry={() => void products.refetch()} />;
  }
  if (!status.data || !products.data) {
    return null;
  }
  const categoryList = categories.data?.categories ?? [];

  return (
    <div className="space-y-6">
      <RestrictionList restrictions={status.data.restrictions} />
      {allowed ? (
        categories.isError ? (
          <ErrorBlock message={getErrorMessage(categories.error)} onRetry={() => void categories.refetch()} />
        ) : (
          <NewProduct categories={categoryList} sellerLicense={sellerLicense} onCreated={refresh} />
        )
      ) : (
        <p className="text-sm text-muted-foreground">Product changes are blocked. The list is read only.</p>
      )}
      {products.data.products.length === 0 ? <EmptyBlock title="No products yet." /> : (
        <ProductTable
          products={products.data.products}
          stockRows={inventory.data?.products ?? null}
          categories={categoryList}
          editable={allowed}
          sellerLicense={sellerLicense}
          onChanged={refresh}
        />
      )}
    </div>
  );
}

function NewProduct({
  categories,
  sellerLicense,
  onCreated,
}: {
  categories: MarketplaceCategory[];
  sellerLicense: string | null;
  onCreated: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>New product</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New product</DialogTitle>
          </DialogHeader>
          {open ? (
            <CreateCatalog
              categories={categories}
              sellerLicense={sellerLicense}
              onCreated={async () => {
                setOpen(false);
                await onCreated();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CreateCatalog({
  categories,
  sellerLicense,
  onCreated,
}: {
  categories: MarketplaceCategory[];
  sellerLicense: string | null;
  onCreated: () => Promise<void>;
}) {
  const [version, setVersion] = useState(0);
  return (
    <CatalogEditor
      key={version}
      categories={categories}
      initial={emptyCatalogForm()}
      initialVariants={[]}
      submitLabel="Create draft"
      openingStock
      sellerLicense={sellerLicense}
      onSubmit={async (values, variants) => {
        const body = catalogWrite(values, variants, sellerLicense);
        if ("error" in body) {
          throw new Error(body.error);
        }
        await createCatalogProduct(body);
        toast.add({ title: "Product saved", type: "success" });
        setVersion((current) => current + 1);
        await onCreated();
      }}
    />
  );
}

function editStock(product: MarketplaceProduct, row: InventoryProduct | undefined): CatalogStock | null {
  if (!row) {
    return null;
  }
  const perBranch = stockedPerBranch(row);
  return {
    perBranch,
    total: perBranch ? branchStockTotal(row) : row.stockOnHand,
    reservedQuantity: row.reservedQuantity,
    branchStockHref: marketplaceBranchStockPath(product.id),
    outOfStockWithNoUnits: outOfStockWithNoUnits(product),
  };
}

function ProductTable({
  products,
  stockRows,
  categories,
  editable,
  sellerLicense,
  onChanged,
}: {
  products: MarketplaceProduct[];
  stockRows: InventoryProduct[] | null;
  categories: MarketplaceCategory[];
  editable: boolean;
  sellerLicense: string | null;
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<MarketplaceProduct | null>(null);
  const [images, setImages] = useState<MarketplaceProduct | null>(null);
  const [archiving, setArchiving] = useState<MarketplaceProduct | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function run(product: MarketplaceProduct, action: "publish" | "submit" | "resume" | "pause" | "archive") {
    setPendingId(product.id);
    setMessage(null);
    const call = action === "pause" ? pauseCatalogProduct : action === "resume" ? resumeCatalogProduct : action === "archive" ? archiveCatalogProduct : publishCatalogProduct;
    try {
      const saved = await call(product.id);
      if (action === "submit" || saved.status === "pending_review") {
        setNotice("Waiting for review.");
      } else {
        toast.add({ title: "Product updated", type: "success" });
      }
      setArchiving(null);
      await onChanged();
    } catch (error) {
      if (isStatus(error, 409)) {
        await onChanged();
      }
      setMessage(getErrorMessage(error));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {notice ? <p className="text-sm" role="status">{notice}</p> : null}
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Selling price</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Status</TableHead>
            {editable ? <TableHead>Actions</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => {
            const category = categories.find((item) => item.id === product.categoryId);
            const foodIssue = foodListingIssue(product, sellerLicense, new Date());
            const note = [catalogStatusNote(product), foodIssue ? `${foodListingMessage(foodIssue)}. Do not publish it or take a reservation.` : null].filter(Boolean).join(" ");
            const actions = ownerCatalogRow(catalogActions(product, category).filter((item) => !foodIssue || (item.action !== "publish" && item.action !== "submit" && item.action !== "resume")));
            const expiryNote = product.foodCompliance ? expiryWarning(product.expiryOn, new Date()) : null;
            return (
              <TableRow key={product.id}>
                <TableCell>
                  {product.name}
                  {product.foodCompliance && product.expiryOn ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Expires {formatDateTime(product.expiryOn)}
                      {expiryNote ? ` · ${expiryNote}` : ""}
                    </p>
                  ) : null}
                </TableCell>
                <TableCell>{product.sku}</TableCell>
                <TableCell>{formatPaise(product.sellingPricePaise)}</TableCell>
                <TableCell>{product.quantity}</TableCell>
                <TableCell className="whitespace-normal">
                  <StatusText label={marketplaceWords(product.status)} tone={statusTone(product.status)} />
                  {note ? <p className="mt-1 max-w-xs text-xs text-muted-foreground">{note}</p> : null}
                </TableCell>
                {editable ? (
                  <TableCell className="whitespace-normal">
                    <div className="flex max-w-xs flex-wrap gap-2">
                      {actions.primary ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={pendingId === product.id}
                          onClick={() => void run(product, actions.primary!.action)}
                        >
                          {actions.primary.label}
                        </Button>
                      ) : null}
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" />}>
                          Actions
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditing(product)}>Edit</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setImages(product)}>Images</DropdownMenuItem>
                          {actions.menu.map((item) => (
                            <DropdownMenuItem
                              key={item.action}
                              variant={item.action === "archive" ? "destructive" : "default"}
                              disabled={pendingId === product.id}
                              onClick={() => {
                                if (item.action === "archive") {
                                  setArchiving(product);
                                  return;
                                }
                                void run(product, item.action);
                              }}
                            >
                              {item.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <Dialog open={images !== null} onOpenChange={(open) => { if (!open) setImages(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{images ? `${images.name} images` : "Images"}</DialogTitle>
          </DialogHeader>
          {images ? <ProductImages product={images} /> : null}
        </DialogContent>
      </Dialog>
      <Dialog open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit product</DialogTitle>
          </DialogHeader>
          {editing ? (
            <CatalogEditor
              key={editing.id}
              stock={editStock(editing, stockRows?.find((row) => row.id === editing.id))}
              categories={categories}
              currentCategoryId={editing.categoryId}
              initial={formValues(editing)}
              initialVariants={editing.variants}
              sellerLicense={sellerLicense}
              submitLabel="Save"
              onSubmit={async (values, variants) => {
                const next = catalogWrite(values, variants, sellerLicense);
                if ("error" in next) {
                  throw new Error(next.error);
                }
                const stockRow = stockRows?.find((row) => row.id === editing.id);
                const patch = catalogPatch(editing, next, stockRow ? { perBranch: stockedPerBranch(stockRow) } : null);
                if ("error" in patch) {
                  throw new Error(patch.error);
                }
                let saved: MarketplaceProduct;
                try {
                  saved = await updateCatalogProduct(editing.id, patch);
                } catch (error) {
                  if (isStatus(error, 400) || isStatus(error, 404) || isStatus(error, 409)) {
                    await onChanged();
                  }
                  throw error;
                }
                const category = categories.find((item) => item.id === saved.categoryId);
                if (needsReviewAgain({
                  previousStatus: editing.status,
                  nextStatus: saved.status,
                  requiresApproval: category?.requiresApproval === true,
                  changedReviewField: changedReviewField(editing, patch),
                })) {
                  setNotice(REVIEW_AGAIN_MESSAGE);
                } else {
                  toast.add({ title: "Product saved", type: "success" });
                }
                setEditing(null);
                await onChanged();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog open={archiving !== null} onOpenChange={(open) => { if (!open) setArchiving(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive product</DialogTitle>
            <DialogDescription>{ARCHIVE_MESSAGE}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setArchiving(null)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={archiving !== null && pendingId === archiving.id} onClick={() => { if (archiving) void run(archiving, "archive"); }}>
              Archive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function formValues(product: MarketplaceProduct): CatalogFormValues {
  return {
    name: product.name,
    categoryId: product.categoryId,
    sku: product.sku ?? "",
    regularRupees: paiseToRupees(product.regularPricePaise),
    sellingRupees: paiseToRupees(product.sellingPricePaise),
    quantity: String(product.quantity),
    brand: product.brand ?? "",
    description: product.description ?? "",
    pickupLocation: product.pickupLocation ?? "",
    availability: product.availability,
    nonDiscounted: product.nonDiscounted,
    foodCompliance: product.foodCompliance,
    manufacturer: product.manufacturer ?? "",
    batchNumber: product.batchNumber ?? "",
    fssaiLicense: product.fssaiLicense ?? "",
    expiryOn: expiryLocalInput(product.expiryOn),
  };
}

function ProductImages({ product }: { product: MarketplaceProduct }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState<Array<ProductImageUpload & { fileName: string; previewUrl: string }>>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"upload" | "remove" | null>(null);
  const previews = useRef<string[]>([]);

  useEffect(() => {
    const urls = previews;
    return () => {
      for (const url of urls.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  async function upload(picked: File) {
    if (saved.length >= 8) {
      setMessage("Product images exceed the upload limit");
      return;
    }
    setPending("upload");
    const file = await optimizeImage(picked, "photo");
    setPending(null);
    const bytes = await readMarketplaceImage(file);
    const problem = marketplaceImageError({ size: file.size, bytes });
    if (problem) {
      setMessage(problem);
      return;
    }
    setPending("upload");
    setMessage(null);
    try {
      const image = await uploadCatalogImage(product.id, file);
      const previewUrl = URL.createObjectURL(file);
      previews.current.push(previewUrl);
      setSaved((current) => [...current, { ...image, fileName: file.name, previewUrl }]);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  }

  function remove(image: ProductImageUpload & { previewUrl: string }) {
    setPending("remove");
    setMessage(null);
    void removeCatalogImage(product.id, image.id)
      .then(() => {
        URL.revokeObjectURL(image.previewUrl);
        previews.current = previews.current.filter((url) => url !== image.previewUrl);
        setSaved((current) => current.filter((item) => item.id !== image.id));
      })
      .catch((error: unknown) => setMessage(getErrorMessage(error)))
      .finally(() => setPending(null));
  }

  return (
    <section className="space-y-3">
      <p className="text-sm text-muted-foreground">Uploaded images are saved. This page does not load them back as files.</p>
      <p className="text-sm text-muted-foreground">PNG, JPEG, or WEBP, up to 2 MB. At most 8 images.</p>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {saved.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3">
          {saved.map((image) => (
            <li key={image.id} className="space-y-2">
              <div
                role="img"
                aria-label={image.fileName}
                className="aspect-square w-full rounded-lg border border-border bg-muted bg-cover bg-center"
                style={{ backgroundImage: `url("${image.previewUrl}")` }}
              />
              <p className="truncate text-xs text-muted-foreground">{image.fileName}</p>
              <Button type="button" size="sm" variant="outline" disabled={pending !== null} onClick={() => remove(image)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <Button type="button" variant="outline" disabled={pending !== null || saved.length >= 8} onClick={() => inputRef.current?.click()}>
        {pending === "upload" ? "Adding" : "Add image"}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="Add image"
        disabled={pending !== null || saved.length >= 8}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            void upload(file);
          }
        }}
      />
    </section>
  );
}

function statusTone(status: MarketplaceProduct["status"]): StatusTone {
  if (status === "published" || status === "approved") return "success";
  if (status === "suspended" || status === "out_of_stock") return "warning";
  if (status === "pending_review") return "info";
  return "muted";
}
