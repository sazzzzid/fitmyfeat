"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  intervalDays,
  PLAN_INTERVAL_CHOICES,
  productFormSchema,
  type PlanIntervalChoice,
  type ProductFormValues,
} from "@/features/members/schemas/product-form-schema";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  const [benefit, setBenefit] = useState("");
  const [benefits, setBenefits] = useState(defaultValues.benefits);
  const [interval, setInterval] = useState(defaultValues.planInterval);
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
      <div className="space-y-2">
        <Label htmlFor="product-interval">Interval</Label>
        <select
          id="product-interval"
          className="h-9 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
          value={interval}
          onChange={(event) => {
            const next = event.target.value as PlanIntervalChoice;
            setInterval(next);
            form.setValue("planInterval", next, { shouldDirty: true });
            if (next !== "custom") {
              form.setValue("durationDays", String(intervalDays(next)), { shouldDirty: true });
            }
          }}
        >
          {PLAN_INTERVAL_CHOICES.map((choice) => (
            <option key={choice} value={choice}>
              {choice === "custom" ? "Custom duration" : choice}
            </option>
          ))}
        </select>
      </div>
      <FormField
        id="product-duration"
        label="Duration (days)"
        inputMode="numeric"
        disabled={interval !== "custom"}
        error={errors.durationDays?.message}
        {...form.register("durationDays")}
      />
      <p className="-mt-3 text-xs text-subtle-foreground">
        Monthly, quarterly, and yearly set the length to 30, 90, and 365 days. A custom plan sends only the day count.
      </p>
      <div className="space-y-2">
        <p className="text-sm font-medium">Benefits</p>
        <ul className="space-y-2">
          {benefits.map((label) => (
            <li key={label} className="flex items-center justify-between gap-3 text-sm">
              <span>{label}</span>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const next = benefits.filter((item) => item !== label);
                  setBenefits(next);
                  form.setValue("benefits", next, { shouldDirty: true });
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <FormField id="product-benefit" label="Add a benefit" value={benefit} onChange={(event) => setBenefit(event.target.value)} />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!/^[\w .,&-]{1,40}$/.test(benefit) || !/[^ \t\r\n]/.test(benefit) || benefits.includes(benefit) || benefits.length >= 20) {
                form.setError("benefits", { message: "Membership product values are not valid" });
                return;
              }
              const next = [...benefits, benefit];
              form.clearErrors("benefits");
              setBenefits(next);
              form.setValue("benefits", next, { shouldDirty: true });
              setBenefit("");
            }}
          >
            Add
          </Button>
        </div>
        {errors.benefits?.message ? <p className="text-sm text-destructive">{errors.benefits.message}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="product-rules">Rules</Label>
        <Textarea id="product-rules" {...form.register("rules")} />
        {errors.rules ? <p className="text-sm text-destructive">{errors.rules.message}</p> : null}
      </div>
      <p className="text-xs text-subtle-foreground">Saving a plan does not change a membership that was already assigned.</p>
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
