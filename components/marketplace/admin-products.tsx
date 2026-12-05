"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ReasonDialog } from "@/components/marketplace/reason-dialog";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/layout/page-states";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { formatPaise } from "@/lib/format";
import { getErrorMessage, isStatus } from "@/lib/api/client";
import {
  getAdminCatalogProducts,
  getProductReports,
  reportAdminCatalogProduct,
  requestCatalogDocuments,
  reviewAdminCatalogProduct,
  type AdminCatalogProduct,
} from "@/lib/api/marketplace-catalog";
import { queryKeys } from "@/lib/api/query-keys";
import { adminCatalogRow, type AdminCatalogReview } from "@/lib/marketplace/catalog";
import { formatMarketplaceTime, marketplaceWords } from "@/lib/marketplace/rules";
import type { MarketplaceProductStatus } from "@/types/marketplace";

const STATUSES: MarketplaceProductStatus[] = [
  "draft",
  "pending_review",
  "approved",
  "published",
  "paused",
  "out_of_stock",
  "archived",
  "suspended",
];

type ReviewAction = AdminCatalogReview;

export function AdminCatalogProducts() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const products = useQuery({
    queryKey: queryKeys.adminCatalogProducts(status),
    queryFn: () => getAdminCatalogProducts(status),
  });
  const reports = useQuery({ queryKey: queryKeys.productReports, queryFn: getProductReports });
  const [request, setRequest] = useState<{ product: AdminCatalogProduct; action: ReviewAction } | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.adminCatalogProducts(status) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.productReports });
  }

  return (
    <div className="space-y-8">
      <div className="max-w-sm">
        <ChoiceSelect
          id="catalog-status-filter"
          label="Status"
          value={status.length > 0 ? status : "all"}
          items={[{ value: "all", label: "All statuses" }, ...STATUSES.map((item) => ({ value: item, label: marketplaceWords(item) }))]}
          onChange={(value) => setStatus(value === "all" ? "" : value)}
        />
      </div>
      {sent ? <p className="text-sm" role="status">{sent}</p> : null}
      {products.isPending ? <LoadingBlock /> : null}
      {products.isError ? <ErrorBlock message={getErrorMessage(products.error)} onRetry={() => void products.refetch()} /> : null}
      {products.data && products.data.products.length === 0 ? <EmptyBlock title="No products found." /> : null}
      {products.data && products.data.products.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Gym</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.data.products.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="whitespace-normal">{product.gymName}</TableCell>
                <TableCell>{product.name}</TableCell>
                <TableCell>{product.categoryName}</TableCell>
                <TableCell>{product.sku}</TableCell>
                <TableCell>{formatPaise(product.sellingPricePaise)}</TableCell>
                <TableCell>{product.quantity}</TableCell>
                <TableCell>{marketplaceWords(product.status)}</TableCell>
                <TableCell className="whitespace-normal">
                  <AdminProductActions product={product} onChoose={(action) => setRequest({ product, action })} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Reports</h2>
        {reports.isError ? <ErrorBlock message={getErrorMessage(reports.error)} onRetry={() => void reports.refetch()} /> : null}
        {reports.data && reports.data.reports.length === 0 ? <EmptyBlock title="No product reports." /> : null}
        {reports.data && reports.data.reports.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.data.reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>{formatMarketplaceTime(report.createdAt)}</TableCell>
                  <TableCell>{report.productName}</TableCell>
                  <TableCell className="whitespace-normal">{report.reason}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </section>
      <ReasonDialog
        open={request !== null}
        title={request ? actionTitle(request.action) : "Update product"}
        description={request?.action === "reinstate" ? "The product returns to approved. The gym must publish it again." : request?.action === "suspend" ? "Suspending blocks the product for a safety or recall concern. The product is not deleted." : request?.action === "documents" ? "There is no document upload on this screen." : undefined}
        onOpenChange={(open) => { if (!open) setRequest(null); }}
        onConfirm={async (reason) => {
          if (!request) return;
          try {
            if (request.action === "report") {
              await reportAdminCatalogProduct(request.product.id, reason);
            } else if (request.action === "documents") {
              await requestCatalogDocuments(request.product.id, reason);
              setSent("Document request sent.");
            } else {
              await reviewAdminCatalogProduct(request.product.id, request.action, reason);
            }
            toast.add({ title: "Product updated", type: "success" });
            setRequest(null);
            await refresh();
          } catch (error) {
            if (isStatus(error, 409)) {
              await refresh();
            }
            throw error;
          }
        }}
      />
    </div>
  );
}

function AdminProductActions({
  product,
  onChoose,
}: {
  product: AdminCatalogProduct;
  onChoose: (action: ReviewAction) => void;
}) {
  const row = adminCatalogRow(product.status);
  return (
    <div className="flex max-w-xs flex-wrap gap-1">
      {row.primary ? (
        <Button type="button" size="xs" onClick={() => onChoose(row.primary!.action)}>{row.primary.label}</Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="xs" />}>
          Actions
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {row.menu.map((item) => (
            <DropdownMenuItem key={item.action} onClick={() => onChoose(item.action)}>
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function actionTitle(action: ReviewAction): string {
  if (action === "approve") return "Approve product";
  if (action === "reject") return "Reject product";
  if (action === "suspend") return "Suspend product";
  if (action === "reinstate") return "Reinstate product";
  if (action === "documents") return "Request documents";
  return "Report product";
}
