"use client";

import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { FormField } from "@/components/layout/form-field";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatPaise } from "@/lib/format";
import { PAYMENT_METHODS, type PaymentMethod } from "@/types/member";
import type { MembershipPaymentValues } from "@/components/owner/membership-payment-schema";

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
};

const METHODS = PAYMENT_METHODS.map((method) => ({ value: method, label: METHOD_LABEL[method] }));

export const LIST_PRICE_NOTE =
  "The member list keeps the list price and does not show the amount received.";

export function MembershipPaymentFields({
  register,
  control,
  errors,
  listPricePaise,
}: {
  register: UseFormRegister<MembershipPaymentValues>;
  control: Control<MembershipPaymentValues>;
  errors: FieldErrors<MembershipPaymentValues>;
  listPricePaise: number | null;
}) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <FormField
          id="payment-amount"
          label="Amount received (₹)"
          inputMode="decimal"
          autoComplete="off"
          error={errors.amountRupees?.message}
          {...register("amountRupees")}
        />
        {listPricePaise !== null ? (
          <p className="text-xs text-muted-foreground">List price {formatPaise(listPricePaise)}</p>
        ) : null}
      </div>
      <FormField
        id="payment-date"
        label="Paid on"
        type="date"
        error={errors.paidOn?.message}
        {...register("paidOn")}
      />
      <div className="space-y-2">
        <Label id="payment-method-label">Method</Label>
        <Controller
          control={control}
          name="method"
          render={({ field }) => (
            <Select
              items={METHODS}
              value={field.value === "" ? null : field.value}
              onValueChange={(value) => field.onChange(value ?? "")}
            >
              <SelectTrigger
                className="h-9 w-full"
                aria-labelledby="payment-method-label"
                aria-invalid={errors.method ? true : undefined}
                onBlur={field.onBlur}
              >
                <SelectValue placeholder="Choose a method" />
              </SelectTrigger>
              <SelectContent>
                {METHODS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.method ? <p className="text-sm text-destructive">{errors.method.message}</p> : null}
      </div>
    </div>
  );
}
