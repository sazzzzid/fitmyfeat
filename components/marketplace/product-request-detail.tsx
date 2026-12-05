"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { CatalogEditor } from "@/components/marketplace/catalog-editor";
import { catalogWrite, emptyCatalogForm } from "@/components/marketplace/catalog-form";
import { PrivateBlobImage } from "@/components/marketplace/private-image";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { ROUTES } from "@/constants/routes";
import { optimizeImage } from "@/lib/images/optimize";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import { getGymMarketplaceCategories, getGymMarketplaceProducts } from "@/lib/api/marketplace";
import { getSellerProfile } from "@/lib/api/marketplace-seller";
import {
  addProductRequestNote,
  createProductFromRequest,
  flagProductRequest,
  getProductRequest,
  getProductRequestImage,
  linkProductRequest,
  updateProductRequestStatus,
  uploadProductRequestImage,
} from "@/lib/api/marketplace-support";
import { queryKeys } from "@/lib/api/query-keys";
import { formatPaise } from "@/lib/format";
import { formatMarketplaceTime } from "@/lib/marketplace/rules";
import {
  canLinkRequestProduct,
  MAX_SUPPORT_IMAGES,
  nextRequestStatuses,
  readSupportImageError,
  requestReasonRequired,
  requestStatusBody,
  requestStatusLabel,
} from "@/lib/marketplace/support";

export function ProductRequestDetail({ requestId }: { requestId: string }) {
  const queryClient = useQueryClient();
  const request = useQuery({
    queryKey: queryKeys.productRequest(requestId),
    queryFn: () => getProductRequest(requestId),
    enabled: requestId.length > 0,
  });
  const products = useQuery({ queryKey: queryKeys.gymMarketplaceProducts, queryFn: getGymMarketplaceProducts });
  const categories = useQuery({ queryKey: queryKeys.gymMarketplaceCategories, queryFn: getGymMarketplaceCategories });
  const seller = useQuery({
    queryKey: queryKeys.sellerProfile,
    queryFn: getSellerProfile,
    retry: (failureCount, error) => failureCount < 2 && !isStatus(error, 404) && !isStatus(error, 409),
  });
  const sellerLicense = seller.data?.fssaiLicense ?? null;
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [duplicateOfId, setDuplicateOfId] = useState("");
  const [note, setNote] = useState("");
  const [productId, setProductId] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [flagging, setFlagging] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.productRequest(requestId) });
    await queryClient.invalidateQueries({ queryKey: ["gym-marketplace", "product-requests"] });
    await queryClient.invalidateQueries({ queryKey: queryKeys.gymMarketplaceProducts });
  }

  if (requestId.length === 0) {
    return <EmptyBlock title="Request was not found" />;
  }
  if (request.isPending) {
    return <LoadingBlock />;
  }
  if (request.isError) {
    return <ErrorBlock message={getErrorMessage(request.error)} onRetry={() => void request.refetch()} />;
  }
  if (!request.data) {
    return null;
  }

  const detail = request.data;
  const moves = nextRequestStatuses(detail.status).map((item) => ({ value: item, label: requestStatusLabel(item) }));
  const selected = status || moves[0]?.value || "";

  return (
    <div className="space-y-8">
      <Link href={ROUTES.ownerMarketplaceRequests} className="text-sm text-primary-strong underline-offset-4 hover:underline">All requests</Link>
      <section className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">{detail.requestNumber}</h2>
          <p className="text-sm">{requestStatusLabel(detail.status)}</p>
        </div>
        <p className="text-sm">{detail.memberName ?? "Member"} · {detail.productName} · {detail.brand}</p>
        <p className="text-sm">{detail.categoryLabel} · {detail.variantLabel} · Quantity {detail.quantity}</p>
        <p className="text-sm">{detail.description}</p>
        {detail.budgetPaise !== null ? <p className="text-sm">Budget {formatPaise(detail.budgetPaise)}</p> : null}
        {detail.note ? <p className="text-sm">{detail.note}</p> : null}
        {detail.duplicateOfId ? <p className="text-sm text-muted-foreground">Duplicate of {detail.duplicateOfId}</p> : null}
        {detail.escalated ? <p className="text-sm">Open for 7 days. It was not closed automatically.</p> : null}
        {detail.flagged ? <p className="text-sm">Flagged{detail.flagReason ? `: ${detail.flagReason}` : ""}. The request was not deleted.</p> : null}
        <p className="text-sm text-muted-foreground">This is not an order.</p>
      </section>
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      {moves.length > 0 ? (
        <form
          className="grid max-w-xl gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const body = requestStatusBody({ from: detail.status, status: selected, reason, duplicateOfId });
            if ("error" in body) {
              setMessage(body.error);
              return;
            }
            setPending(true);
            setMessage(null);
            void updateProductRequestStatus(requestId, body)
              .then(async () => {
                toast.add({ title: "Status updated.", type: "success" });
                setReason("");
                setDuplicateOfId("");
                await refresh();
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(false));
          }}
        >
          <ChoiceSelect id="request-next-status" label="Next status" value={selected} items={moves} onChange={setStatus} />
          {selected === "contact_member" ? <p className="text-sm text-muted-foreground">This only changes the status. It does not send a message.</p> : null}
          {requestReasonRequired(selected) ? (
            <div className="space-y-2">
              <Label htmlFor="request-reason">Reason</Label>
              <Textarea id="request-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
          ) : null}
          {selected === "closed" ? (
            <FormField id="request-duplicate" label="Duplicate of request id (optional)" value={duplicateOfId} onChange={(event) => setDuplicateOfId(event.target.value)} autoComplete="off" />
          ) : null}
          <Button type="submit" disabled={pending}>{pending ? "Saving" : "Update status"}</Button>
        </form>
      ) : null}
      <section className="max-w-xl space-y-3">
        <h2 className="text-base font-semibold">Notes</h2>
        {detail.notes.length === 0 ? <p className="text-sm text-muted-foreground">No notes.</p> : null}
        <ul className="space-y-2">
          {detail.notes.map((item) => (
            <li key={item.id} className="text-sm">
              <p>{item.note}</p>
              <p className="text-muted-foreground">{formatMarketplaceTime(item.createdAt)}</p>
            </li>
          ))}
        </ul>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            const text = note.trim();
            if (text.length < 1 || text.length > 500) {
              setMessage("Enter a note of 1 to 500 characters.");
              return;
            }
            setPending(true);
            setMessage(null);
            void addProductRequestNote(requestId, text)
              .then(async () => {
                setNote("");
                await refresh();
              })
              .catch((error: unknown) => setMessage(getErrorMessage(error)))
              .finally(() => setPending(false));
          }}
        >
          <Label htmlFor="request-note-add">Add a note</Label>
          <Textarea id="request-note-add" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
          <Button type="submit" variant="outline" disabled={pending}>Add note</Button>
        </form>
      </section>
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Images</h2>
        <p className="text-sm text-muted-foreground">Optional. At most 3 JPG, PNG, or WebP images, 5 MB each.</p>
        <ul className="space-y-3">
          {detail.images.map((image) => (
            <li key={image.id}>
              <PrivateBlobImage
                queryKey={queryKeys.requestImage(requestId, image.id)}
                queryFn={() => getProductRequestImage(requestId, image.id)}
                alt="Product request"
                missingMessage="Image must be a JPG, PNG, or WebP up to 5 MB"
              />
            </li>
          ))}
        </ul>
        {detail.images.length >= MAX_SUPPORT_IMAGES ? <p className="text-sm">No more than 3 images can be attached.</p> : (
          <input
            aria-label="Add image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="block text-sm"
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (!picked) {
                return;
              }
              void optimizeImage(picked, "photo").then(async (file) => {
                const problem = await readSupportImageError(file);
                if (problem) {
                  setMessage(problem);
                  return;
                }
                setPending(true);
                setMessage(null);
                void uploadProductRequestImage(requestId, file)
                  .then(async () => refresh())
                  .catch((error: unknown) => setMessage(getErrorMessage(error)))
                  .finally(() => setPending(false));
              });
            }}
          />
        )}
      </section>
      {canLinkRequestProduct(detail.status) ? (
        <section className="grid max-w-xl gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Product</h2>
            <p className="text-sm text-muted-foreground">Linking or creating a draft marks the request as product available. It does not reserve stock or take payment, and a new product stays a draft.</p>
          </div>
          {products.isError ? <ErrorBlock message={getErrorMessage(products.error)} onRetry={() => void products.refetch()} /> : null}
          <ChoiceSelect
            id="request-product"
            label="Existing product"
            value={productId}
            items={(products.data?.products ?? []).map((product) => ({ value: product.id, label: product.name }))}
            placeholder="Choose a product"
            onChange={setProductId}
          />
          <Button
            type="button"
            variant="outline"
            disabled={pending || productId.length === 0}
            onClick={() => {
              setPending(true);
              setMessage(null);
              void linkProductRequest(requestId, productId)
                .then(async () => {
                  toast.add({ title: "Product linked. Nothing was reserved.", type: "success" });
                  await refresh();
                })
                .catch((error: unknown) => setMessage(getErrorMessage(error)))
                .finally(() => setPending(false));
            }}
          >
            Link product
          </Button>
          <Button type="button" variant="outline" onClick={() => setDrafting((open) => !open)}>{drafting ? "Hide draft form" : "Create a draft product"}</Button>
          {drafting && categories.data ? (
            <CatalogEditor
              categories={categories.data.categories}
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
                await createProductFromRequest(requestId, body);
                toast.add({ title: "Draft created. It was not published.", type: "success" });
                setDrafting(false);
                await refresh();
              }}
            />
          ) : null}
          {drafting && categories.isError ? <ErrorBlock message={getErrorMessage(categories.error)} onRetry={() => void categories.refetch()} /> : null}
        </section>
      ) : null}
      <Button type="button" variant="outline" onClick={() => setFlagging(true)}>Flag content</Button>
      <ReasonDialog
        open={flagging}
        title="Flag this request"
        description="This records inappropriate content. It does not delete the request or change its status."
        onOpenChange={setFlagging}
        onConfirm={async (flagReason) => {
          await flagProductRequest(requestId, flagReason);
          setFlagging(false);
          toast.add({ title: "Request flagged. It was not deleted.", type: "success" });
          await refresh();
        }}
      />
    </div>
  );
}
