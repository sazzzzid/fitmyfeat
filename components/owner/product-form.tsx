"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { productFormSchema, type ProductFormValues } from "@/components/owner/product-form-schema";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { getErrorMessage } from "@/lib/api/client";

export function ProductForm({
  mode,
  defaultValues,
  onSave,
  onCancel,
}: {
  mode: "create" | "edit";
  defaultValues: ProductFormValues;
  onSave: (values: ProductFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting;
  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await onSave(values);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}
      <FormField id="product-name" label="Name" autoComplete="off" error={errors.name?.message} {...form.register("name")} />
      <FormField id="product-price" label="Price (₹)" inputMode="decimal" error={errors.priceRupees?.message} {...form.register("priceRupees")} />
      <FormField id="product-duration" label="Duration (days)" inputMode="numeric" error={errors.durationDays?.message} {...form.register("durationDays")} />
      <p className="-mt-3 text-xs text-subtle-foreground">A day is 24 hours, from 1 to 3650.</p>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving" : mode === "create" ? "Create product" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
