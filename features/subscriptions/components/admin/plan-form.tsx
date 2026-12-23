"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch, type Control } from "react-hook-form";
import {
  BILLING_INTERVALS,
  PLAN_FEATURE_FIELDS,
  planFormSchema,
  toUpdateRequest,
  type PlanFormMode,
  type PlanFormValues,
} from "@/features/subscriptions/schemas/plan-form-schema";
import { ChoiceSelect } from "@/components/layout/choice-select";
import { FormField } from "@/components/layout/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/lib/api/client";
import type { Plan } from "@/features/subscriptions/types/plan";

type LimitName = "maxMembers" | "maxStaff" | "maxBranches" | "maxStorageBytes";

const LIMITS: { name: LimitName; label: string }[] = [
  { name: "maxStaff", label: "Max staff" },
  { name: "maxMembers", label: "Max members" },
  { name: "maxBranches", label: "Max branches" },
  { name: "maxStorageBytes", label: "Storage quota (bytes)" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="-mt-2 text-xs text-subtle-foreground">{children}</p>;
}

// Controller keeps the typed value in form state while the input is disabled.
function LimitField({ control, name, label }: { control: Control<PlanFormValues>; name: LimitName; label: string }) {
  const unlimited = useWatch({ control, name: `${name}.unlimited` });
  const id = `plan-${name}`;

  return (
    <div className="grid grid-cols-[1fr_auto] items-end gap-3">
      <Controller
        control={control}
        name={`${name}.value`}
        render={({ field, fieldState }) => (
          <FormField
            id={id}
            label={label}
            inputMode="numeric"
            {...field}
            value={unlimited ? "" : field.value}
            disabled={unlimited}
            error={unlimited ? undefined : fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name={`${name}.unlimited`}
        render={({ field }) => (
          <Label className="h-9 cursor-pointer text-sm font-normal text-muted-foreground">
            <Checkbox
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked)}
              onBlur={field.onBlur}
              aria-controls={id}
            />
            Unlimited
          </Label>
        )}
      />
    </div>
  );
}

export function PlanForm({
  mode,
  plan,
  defaultValues,
  onSave,
  onCancel,
}: {
  mode: PlanFormMode;
  plan: Plan | null;
  defaultValues: PlanFormValues;
  onSave: (values: PlanFormValues) => Promise<void>;
  onCancel: () => void;
}) {
  const form = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema(mode)),
    defaultValues,
  });
  const errors = form.formState.errors;
  const submitting = form.formState.isSubmitting;

  const onSubmit = form.handleSubmit(async (values) => {
    if (mode === "edit" && plan && toUpdateRequest(values, plan) === null) {
      form.setError("root", { message: "No changes to save." });
      return;
    }
    try {
      await onSave(values);
    } catch (error) {
      form.setError("root", { message: getErrorMessage(error) });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {errors.root ? (
        <p className="text-sm text-destructive" role="alert">{errors.root.message}</p>
      ) : null}

      <Section title="Basics">
        {mode === "create" ? (
          <>
            <FormField id="plan-code" label="Code" autoComplete="off" error={errors.code?.message} {...form.register("code")} />
            <Hint>Lowercase letters, digits, and underscores. It can&apos;t be changed later.</Hint>
          </>
        ) : null}
        <FormField id="plan-name" label="Name" error={errors.name?.message} {...form.register("name")} />
        <Controller
          control={form.control}
          name="billingInterval"
          render={({ field }) => (
            <ChoiceSelect
              id="plan-interval"
              label="Billing interval"
              value={field.value}
              items={BILLING_INTERVALS}
              onChange={field.onChange}
            />
          )}
        />
        <Controller
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <Label className="flex h-9 cursor-pointer items-center gap-2 text-sm font-normal">
              <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
              Active
            </Label>
          )}
        />
        <Hint>An inactive plan stays in this list and is hidden from gym owners.</Hint>
      </Section>

      <Section title="Catalog price">
        <FormField id="plan-price" label="Catalog price (₹)" inputMode="decimal" error={errors.priceRupees?.message} {...form.register("priceRupees")} />
        <Hint>Used to tell an upgrade from a downgrade. This is not an amount due.</Hint>
        <FormField id="plan-trial" label="Trial days" inputMode="numeric" error={errors.trialDays?.message} {...form.register("trialDays")} />
        <Hint>0 means the plan has no trial.</Hint>
      </Section>

      <Section title="Limits">
        {LIMITS.map((limit) => (
          <LimitField key={limit.name} control={form.control} name={limit.name} label={limit.label} />
        ))}
      </Section>

      <Section title="Eligibility">
        {PLAN_FEATURE_FIELDS.map((feature) => (
          <Controller
            key={feature.key}
            control={form.control}
            name={feature.key}
            render={({ field }) => (
              <Label className="flex h-9 cursor-pointer items-center gap-2 text-sm font-normal">
                <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
                {feature.label}
              </Label>
            )}
          />
        ))}
        <Hint>These turn eligibility on or off. They are not separate products.</Hint>
      </Section>

      <DialogFooter>
        <Button type="button" variant="outline" disabled={submitting} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving" : mode === "create" ? "Create plan" : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
