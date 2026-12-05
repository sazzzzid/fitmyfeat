"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { catalogFormSchema, type CatalogFormValues } from "@/components/marketplace/catalog-form";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api/client";
import { selectableCategories } from "@/lib/marketplace/catalog";
import { expiryFromLocal, expiryWarning } from "@/lib/marketplace/compliance";
import type { MarketplaceCategory, ProductVariant } from "@/types/marketplace";

export function CatalogEditor({
  categories,
  initial,
  initialVariants,
  currentCategoryId = "",
  submitLabel,
  openingStock = false,
  sellerLicense = null,
  onSubmit,
}: {
  categories: readonly MarketplaceCategory[];
  initial: CatalogFormValues;
  initialVariants: ProductVariant[];
  currentCategoryId?: string;
  submitLabel: string;
  openingStock?: boolean;
  sellerLicense?: string | null;
  onSubmit: (values: CatalogFormValues, variants: ProductVariant[]) => Promise<void>;
}) {
  const form = useForm<CatalogFormValues>({
    resolver: zodResolver(catalogFormSchema),
    defaultValues: initial,
  });
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [available, setAvailable] = useState(initial.availability);
  const [nonDiscounted, setNonDiscounted] = useState(initial.nonDiscounted);
  const [food, setFood] = useState(initial.foodCompliance);
  const [productLicense, setProductLicense] = useState(initial.fssaiLicense);
  const [expiryOn, setExpiryOn] = useState(initial.expiryOn);
  const [variants, setVariants] = useState(initialVariants);
  const [message, setMessage] = useState<string | null>(null);
  const choices = selectableCategories(categories, currentCategoryId);
  const selected = choices.find((category) => category.id === categoryId);
  const errors = form.formState.errors;
  const expiryNotice = food ? expiryWarning(expiryFromLocal(expiryOn) ?? null, new Date()) : null;

  return (
    <form
      className="grid max-w-xl gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        setMessage(null);
        try {
          await onSubmit(
            { ...values, categoryId, availability: available, nonDiscounted, foodCompliance: food },
            variants,
          );
        } catch (error) {
          const text = error instanceof Error && !("statusCode" in error) ? error.message : getErrorMessage(error);
          if (text === "Product SKU is already used") {
            form.setError("sku", { message: text });
            return;
          }
          setMessage(text);
        }
      })}
    >
      {message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null}
      <FormField id="catalog-name" label="Name" error={errors.name?.message} {...form.register("name")} />
      <FormField id="catalog-brand" label="Brand" error={errors.brand?.message} {...form.register("brand")} />
      <div className="space-y-2">
        <Label htmlFor="catalog-description">Description</Label>
        <Textarea id="catalog-description" {...form.register("description")} />
        {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
      </div>
      <ChoiceSelect
        id="catalog-category"
        label="Category"
        value={categoryId}
        items={choices.map((category) => ({ value: category.id, label: category.name }))}
        placeholder="Choose a category"
        error={errors.categoryId?.message}
        onChange={(value) => {
          setCategoryId(value);
          form.setValue("categoryId", value, { shouldValidate: true });
        }}
      />
      {selected?.requiresApproval ? <p className="text-sm text-muted-foreground">This category is reviewed before it can go live.</p> : null}
      <FormField id="catalog-sku" label="SKU" error={errors.sku?.message} {...form.register("sku")} />
      <FormField id="catalog-regular" label="Regular price (₹)" inputMode="decimal" error={errors.regularRupees?.message} {...form.register("regularRupees")} />
      <FormField id="catalog-selling" label="Selling price (₹)" inputMode="decimal" error={errors.sellingRupees?.message} {...form.register("sellingRupees")} />
      <Label className="items-start gap-2 font-normal">
        <Checkbox
          checked={nonDiscounted}
          onCheckedChange={(checked) => {
            const next = checked === true;
            setNonDiscounted(next);
            form.setValue("nonDiscounted", next, { shouldValidate: true });
          }}
        />
        Not a discounted price
      </Label>
      {openingStock ? (
        <FormField id="catalog-quantity" label="Opening quantity" inputMode="numeric" error={errors.quantity?.message} {...form.register("quantity")} />
      ) : (
        <p className="text-sm text-muted-foreground">Stock changes are recorded in Inventory. This form does not change stock on hand.</p>
      )}
      <Label className="items-start gap-2 font-normal">
        <Checkbox
          checked={available}
          onCheckedChange={(checked) => {
            const next = checked === true;
            setAvailable(next);
            form.setValue("availability", next);
          }}
        />
        Available
      </Label>
      <FormField id="catalog-pickup" label="Pickup text" error={errors.pickupLocation?.message} {...form.register("pickupLocation")} />
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="catalog-food" className="font-normal">Food product</Label>
        <Switch
          id="catalog-food"
          checked={food}
          onCheckedChange={(checked) => {
            const next = checked === true;
            setFood(next);
            form.setValue("foodCompliance", next, { shouldValidate: true });
          }}
        />
      </div>
      {food ? (
        <div className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Manufacturer, batch, and a future expiry are required.
            {sellerLicense && productLicense.trim().length === 0
              ? " The seller-profile licence will be used."
              : sellerLicense
                ? ` Seller profile licence: ${sellerLicense}.`
                : " Enter a product licence. The seller profile has none."}
          </p>
          <FormField id="catalog-manufacturer" label="Manufacturer" error={errors.manufacturer?.message} {...form.register("manufacturer")} />
          <FormField id="catalog-batch" label="Batch number" error={errors.batchNumber?.message} {...form.register("batchNumber")} />
          <FormField id="catalog-license" label="Product FSSAI license" autoCapitalize="characters" error={errors.fssaiLicense?.message} {...form.register("fssaiLicense", { onChange: (event) => setProductLicense(event.target.value) })} />
          <FormField id="catalog-expiry" label="Expiry" type="datetime-local" error={errors.expiryOn?.message} {...form.register("expiryOn", { onChange: (event) => setExpiryOn(event.target.value) })} />
          {expiryNotice ? <p className="text-sm text-muted-foreground">{expiryNotice}</p> : null}
        </div>
      ) : null}
      <VariantFields variants={variants} onChange={setVariants} />
      <Button type="submit" disabled={form.formState.isSubmitting} className="w-fit">
        {form.formState.isSubmitting ? "Saving" : submitLabel}
      </Button>
    </form>
  );
}

function VariantFields({
  variants,
  onChange,
}: {
  variants: ProductVariant[];
  onChange: (variants: ProductVariant[]) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Variants</legend>
      {variants.map((variant, index) => (
        <div key={index} className="flex flex-wrap items-end gap-2">
          <FormField
            id={`variant-name-${index}`}
            label="Name"
            value={variant.name}
            onChange={(event) => onChange(variants.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))}
          />
          <FormField
            id={`variant-value-${index}`}
            label="Value"
            value={variant.value}
            onChange={(event) => onChange(variants.map((item, itemIndex) => itemIndex === index ? { ...item, value: event.target.value } : item))}
          />
          <Button type="button" variant="outline" onClick={() => onChange(variants.filter((_, itemIndex) => itemIndex !== index))}>
            Remove variant
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={variants.length >= 12}
        onClick={() => onChange([...variants, { name: "", value: "" }])}
      >
        Add variant
      </Button>
    </fieldset>
  );
}
