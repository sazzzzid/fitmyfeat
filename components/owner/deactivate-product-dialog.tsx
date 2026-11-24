"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/api/client";
import { updateMembershipProduct } from "@/lib/api/membership-products";
import { queryKeys } from "@/lib/api/query-keys";
import type { MembershipProduct } from "@/types/membership-product";

export function DeactivateProductDialog({
  product,
  open,
  onOpenChange,
}: {
  product: MembershipProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const deactivate = useMutation({
    mutationFn: (id: string) => updateMembershipProduct(id, { isActive: false }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.membershipProducts });
      toast.add({ title: "Product deactivated.", type: "success" });
      onOpenChange(false);
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          deactivate.reset();
        }
        onOpenChange(next);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deactivate {product?.name ?? "this product"}?</AlertDialogTitle>
          <AlertDialogDescription>
            It can no longer be assigned. Existing memberships keep working and can still be renewed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deactivate.isError ? (
          <p className="text-sm text-destructive" role="alert">{getErrorMessage(deactivate.error)}</p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deactivate.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={!product || deactivate.isPending}
            onClick={() => {
              if (product) {
                deactivate.mutate(product.id);
              }
            }}
          >
            {deactivate.isPending ? "Deactivating" : "Deactivate product"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
