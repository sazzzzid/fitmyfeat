"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ProductForm } from "@/features/members/components/membership-products/product-form";
import {
  EMPTY_PRODUCT_FORM,
  toCreateRequest,
  toFormValues,
  toUpdateRequest,
  type ProductFormValues,
} from "@/features/members/schemas/product-form-schema";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createMembershipProduct, updateMembershipProduct } from "@/features/members/api/membership-products.fetchers";
import { sessionKeys } from "@/lib/session/session.keys";
import { memberKeys } from "@/features/members/api/members.keys";
import type { MembershipProduct } from "@/features/members/types/membership-product";

/** `product` null means create; a product means edit. */
export function ProductDialog({
  open,
  product,
  onOpenChange,
}: {
  open: boolean;
  product: MembershipProduct | null;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  async function save(values: ProductFormValues) {
    if (product) {
      const body = toUpdateRequest(values, product);
      if (body) {
        await updateMembershipProduct(product.id, body);
      }
    } else {
      await createMembershipProduct(toCreateRequest(values));
      await queryClient.invalidateQueries({ queryKey: sessionKeys.currentUser });
    }
    await queryClient.invalidateQueries({ queryKey: memberKeys.membershipProducts });
    toast.add({ title: product ? "Product updated." : "Product created.", type: "success" });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{product ? `Edit ${product.name}` : "New product"}</DialogTitle>
          <DialogDescription>
            {product
              ? "Changes apply the next time a membership is assigned or renewed. Current memberships keep their values."
              : "The product can be assigned to members as soon as it's created."}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ProductForm
            key={product?.id ?? "new"}
            mode={product ? "edit" : "create"}
            defaultValues={product ? toFormValues(product) : EMPTY_PRODUCT_FORM}
            onSave={save}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
