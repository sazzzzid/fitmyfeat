"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { DeactivateProductDialog } from "@/components/owner/deactivate-product-dialog";
import { isMemberGymBlocked } from "@/components/owner/member-access";
import { MemberGymBlocked } from "@/components/owner/member-gym-blocked";
import { EmptyBlock } from "@/components/layout/page-states";
import { MemberQueryResult } from "@/components/owner/member-query";
import { StatusText } from "@/components/layout/status-text";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { getMembershipProducts, updateMembershipProduct } from "@/lib/api/membership-products";
import { queryKeys } from "@/lib/api/query-keys";
import { formatDays, formatRupees } from "@/lib/format";
import type { MembershipProduct } from "@/types/membership-product";

export function ProductsList({
  canManage,
  onEdit,
}: {
  canManage: boolean;
  onEdit: (product: MembershipProduct) => void;
}) {
  const queryClient = useQueryClient();
  const [deactivating, setDeactivating] = useState<MembershipProduct | null>(null);
  const products = useQuery({ queryKey: queryKeys.membershipProducts, queryFn: getMembershipProducts });
  const activate = useMutation({
    mutationFn: (id: string) => updateMembershipProduct(id, { isActive: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.membershipProducts });
      toast.add({ title: "Product activated.", type: "success" });
    },
    onError: (error) => {
      toast.add({ title: "Unable to activate the product.", description: getErrorMessage(error), type: "error" });
    },
  });

  if (products.isError && isMemberGymBlocked(products.error)) {
    return <MemberGymBlocked />;
  }

  return (
    <MemberQueryResult
      isLoading={products.isLoading}
      isError={products.isError}
      error={products.error}
      onRetry={() => void products.refetch()}
    >
      {products.data && products.data.products.length === 0 ? (
        <EmptyBlock title="No membership products yet." description="Create a product before assigning memberships." />
      ) : products.data ? (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {products.data.products.map((product) => (
              <li key={product.id} className="flex flex-col gap-5 rounded-xl border border-border bg-card px-6 py-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="min-w-0 text-base font-semibold">{product.name}</h2>
                    <StatusText
                      className="shrink-0"
                      label={product.isActive ? "Active" : "Inactive"}
                      tone={product.isActive ? "success" : "muted"}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-2xl font-semibold tabular-nums">{formatRupees(product.price)}</p>
                    <p className="text-sm text-muted-foreground">
                      {product.planInterval ? `${product.planInterval} · ` : ""}
                      {formatDays(product.durationDays)}
                    </p>
                  </div>
                </div>
                {canManage ? (
                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    <Button type="button" variant="outline" className="h-9" onClick={() => onEdit(product)}>
                      Edit
                    </Button>
                    {product.isActive ? (
                      <Button type="button" variant="outline" className="h-9" onClick={() => setDeactivating(product)}>
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9"
                        disabled={activate.isPending && activate.variables === product.id}
                        onClick={() => activate.mutate(product.id)}
                      >
                        {activate.isPending && activate.variables === product.id ? "Activating" : "Activate"}
                      </Button>
                    )}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <DeactivateProductDialog
            product={deactivating}
            open={deactivating !== null}
            onOpenChange={(open) => {
              if (!open) {
                setDeactivating(null);
              }
            }}
          />
        </>
      ) : null}
    </MemberQueryResult>
  );
}
